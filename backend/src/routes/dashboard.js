import { Router } from 'express';
import { AcademicYear, Attendance, Event, Exam, Homework, ImprovementPlan, Mark, ParentMeeting, Student } from '../models/index.js';
import { ah } from '../middleware/error.js';
import { resolveYearId, getRoster, getSettings, clean, oid, round1, avg, todayStr, addDays } from '../utils/helpers.js';

const router = Router();

// Exams of a year in order + every student's average per exam
async function examAverages(yearId) {
  const exams = clean(await Exam.find({ academic_year_id: oid(yearId) }).lean()).sort(
    (a, b) => a.term - b.term || (a.exam_date || '9').localeCompare(b.exam_date || '9') || String(a.created_at).localeCompare(String(b.created_at))
  );
  const marks = await Mark.find({ exam_id: { $in: exams.map((e) => oid(e.id)) }, score: { $ne: null } }).lean();
  const sums = {};
  for (const m of marks) {
    const k = `${m.exam_id}|${m.student_id}`;
    (sums[k] ??= []).push(m.score);
  }
  const perStudent = {};
  for (const [k, v] of Object.entries(sums)) {
    const [e, s] = k.split('|');
    (perStudent[s] ??= {})[e] = avg(v);
  }
  return { exams: exams.filter((e) => Object.values(perStudent).some((p) => p[e.id] != null)), perStudent, marks };
}

export async function analysis(yearId) {
  const settings = await getSettings();
  const { exams, perStudent, marks } = await examAverages(yearId);
  const roster = await getRoster(yearId);

  const improving = [];
  const declining = [];
  const needSupport = [];
  for (const s of roster) {
    const series = exams.map((e) => perStudent[s.id]?.[e.id]).filter((v) => v != null);
    if (!series.length) continue;
    const last = series[series.length - 1];
    if (last < settings.support_threshold) needSupport.push({ ...s, average: round1(last) });
    if (series.length >= 2) {
      const diff = round1(last - series[series.length - 2]);
      if (diff >= 5) improving.push({ ...s, change: diff, average: round1(last) });
      if (diff <= -5) declining.push({ ...s, change: diff, average: round1(last) });
    }
  }

  const examTrend = exams.map((e) => ({
    id: e.id,
    name: e.name,
    term: e.term,
    average: round1(avg(Object.values(perStudent).map((m) => m[e.id]).filter((v) => v != null))),
  }));

  // Subject averages for the most recent exam
  let subjectAverages = [];
  if (exams.length) {
    const lastId = exams[exams.length - 1].id;
    const bySub = {};
    for (const m of marks) if (String(m.exam_id) === lastId) (bySub[m.subject] ??= []).push(m.score);
    subjectAverages = Object.entries(bySub)
      .map(([subject, v]) => ({ subject, average: round1(avg(v)) }))
      .sort((a, b) => a.subject.localeCompare(b.subject));
  }

  return {
    examTrend,
    subjectAverages,
    improving: improving.sort((a, b) => b.change - a.change),
    declining: declining.sort((a, b) => a.change - b.change),
    needSupport: needSupport.sort((a, b) => a.average - b.average),
  };
}

router.get(
  '/',
  ah(async (req, res) => {
    const yearId = await resolveYearId(req);
    const year = clean(await AcademicYear.findById(yearId).lean());
    const roster = await getRoster(yearId);
    const date = todayStr();

    const todays = await Attendance.find({ academic_year_id: oid(yearId), date }).select('status').lean();
    const present = todays.filter((a) => a.status === 'present' || a.status === 'late').length;
    const absent = todays.length - present;

    const all = await Attendance.aggregate([
      { $match: { academic_year_id: oid(yearId) } },
      { $group: { _id: null, total: { $sum: 1 }, present: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } } } },
    ]);
    const an = await analysis(yearId);

    res.json({
      year,
      date,
      totalStudents: roster.length,
      present,
      absent,
      attendanceMarked: todays.length > 0,
      yearAttendance: all[0]?.total ? Math.round((100 * all[0].present) / all[0].total) : null,
      classAverage: an.examTrend.length ? an.examTrend[an.examTrend.length - 1].average : null,
      gender: { male: roster.filter((s) => s.gender === 'Male').length, female: roster.filter((s) => s.gender === 'Female').length },
      ...an,
      reminders: await reminders(yearId, roster),
    });
  })
);

async function reminders(yearId, roster) {
  const list = [];
  const today = todayStr();

  // Birthdays in the next 14 days
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (const s of roster) {
    if (!s.date_of_birth) continue;
    const [, m, d] = s.date_of_birth.split('-').map(Number);
    let next = new Date(now.getFullYear(), m - 1, d);
    if (next < startOfToday) next = new Date(now.getFullYear() + 1, m - 1, d);
    const days = Math.round((next - startOfToday) / 86400000);
    if (days <= 14) list.push({ type: 'birthday', days, date: next.toLocaleDateString('en-CA'), text: `${s.full_name}'s birthday`, student_id: s.id });
  }

  // Events & exams in the next 21 days
  const ev = await Event.find({ start_date: { $gte: today, $lte: addDays(today, 21) } }).sort({ start_date: 1 }).lean();
  for (const e of ev) list.push({ type: e.type === 'exam' ? 'exam' : 'event', date: e.start_date, text: e.title });

  const names = new Map((await Student.find().select('full_name').lean()).map((s) => [String(s._id), s.full_name]));

  // Parent meeting follow-ups
  const pm = await ParentMeeting.find({ follow_up_date: { $gte: addDays(today, -7), $lte: addDays(today, 14) } }).sort({ follow_up_date: 1 }).lean();
  for (const m of pm) list.push({ type: 'meeting', date: m.follow_up_date, text: `Follow up with ${names.get(String(m.student_id))}'s parent`, student_id: String(m.student_id) });

  // Learning support reviews
  const ip = await ImprovementPlan.find({ status: 'in_progress', review_date: { $ne: null, $lte: addDays(today, 14) } }).sort({ review_date: 1 }).lean();
  for (const p of ip) list.push({ type: 'review', date: p.review_date, text: `Review plan: ${names.get(String(p.student_id))} – ${p.target}`, student_id: String(p.student_id) });

  // Exams (already held) with missing marks
  const exams = await Exam.find({ academic_year_id: oid(yearId), $or: [{ exam_date: null }, { exam_date: { $lte: today } }] }).lean();
  if (exams.length) {
    const counts = await Mark.aggregate([
      { $match: { exam_id: { $in: exams.map((e) => e._id) } } },
      { $group: { _id: { e: '$exam_id', s: '$student_id' } } },
      { $group: { _id: '$_id.e', n: { $sum: 1 } } },
    ]);
    const cm = new Map(counts.map((c) => [String(c._id), c.n]));
    for (const e of exams) {
      const marked = cm.get(String(e._id)) || 0;
      if (marked < roster.length) list.push({ type: 'marks', text: `${e.name}: marks missing for ${roster.length - marked} student(s)`, exam_id: String(e._id) });
    }
  }

  // Homework due in the last 3 days
  const hw = await Homework.find({ academic_year_id: oid(yearId), due_date: { $gte: addDays(today, -3), $lte: today } }).lean();
  for (const h of hw) list.push({ type: 'homework', text: `Check homework: ${h.title}`, homework_id: String(h._id) });

  return list.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
}

export default router;
