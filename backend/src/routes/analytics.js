import { Router } from 'express';
import { AcademicYear, Attendance, Exam, Mark, Skill, Student } from '../models/index.js';
import { ah } from '../middleware/error.js';
import { resolveYearId, clean, oid, round1, avg } from '../utils/helpers.js';
import { analysis } from './dashboard.js';

const router = Router();

async function lookups() {
  const years = new Map((await AcademicYear.find().lean()).map((y) => [String(y._id), y]));
  const exams = new Map((await Exam.find().lean()).map((e) => [String(e._id), e]));
  return { years, exams };
}

// Group rows by a key function and average the scores
function groupAvg(rows, keyFn, build) {
  const g = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    if (k === null) continue;
    if (!g.has(k)) g.set(k, { ...build(r), _v: [] });
    g.get(k)._v.push(r.score);
  }
  return [...g.values()].map(({ _v, ...x }) => ({ ...x, average: round1(avg(_v)) }));
}

// Automatic performance analysis for one year
router.get('/class', ah(async (req, res) => res.json(await analysis(await resolveYearId(req)))));

// Grade 3 → 4 → 5 progress for the whole batch
router.get(
  '/progress',
  ah(async (req, res) => {
    const { years, exams } = await lookups();
    const marks = await Mark.find({ score: { $ne: null } }).select('exam_id subject score').lean();
    const info = (m) => {
      const e = exams.get(String(m.exam_id));
      const y = e && years.get(String(e.academic_year_id));
      return e && y ? { e, y } : null;
    };
    const terms = groupAvg(
      marks,
      (m) => (info(m) ? `${info(m).y.year}|${info(m).e.term}` : null),
      (m) => ({ year: info(m).y.year, grade: info(m).y.grade, term: info(m).e.term })
    ).sort((a, b) => a.year - b.year || a.term - b.term);
    const subjects = groupAvg(
      marks,
      (m) => (info(m) ? `${info(m).y.year}|${m.subject}` : null),
      (m) => ({ year: info(m).y.year, grade: info(m).y.grade, subject: m.subject })
    ).sort((a, b) => a.year - b.year || a.subject.localeCompare(b.subject));

    const att = await Attendance.aggregate([
      { $group: { _id: '$academic_year_id', total: { $sum: 1 }, present: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } } } },
    ]);
    const attendance = att
      .map((a) => ({ y: years.get(String(a._id)), a }))
      .filter((x) => x.y)
      .map(({ y, a }) => ({ year: y.year, grade: y.grade, percentage: Math.round((100 * a.present) / a.total) }))
      .sort((a, b) => a.year - b.year);

    res.json({ terms, subjects, attendance });
  })
);

// One student's progress across years, terms and subjects
router.get(
  '/student/:id',
  ah(async (req, res) => {
    const id = oid(req.params.id);
    const { years, exams } = await lookups();
    const marks = (await Mark.find({ student_id: id, score: { $ne: null } }).lean()).filter((m) => exams.has(String(m.exam_id)));
    const ex = (m) => exams.get(String(m.exam_id));
    const yr = (m) => years.get(String(ex(m).academic_year_id));

    const terms = [];
    const byExam = new Map();
    for (const m of marks) (byExam.get(String(m.exam_id)) || byExam.set(String(m.exam_id), []).get(String(m.exam_id))).push(m.score);
    for (const [eid, scores] of byExam) {
      const e = exams.get(eid);
      const y = years.get(String(e.academic_year_id));
      if (!y) continue;
      terms.push({ year: y.year, grade: y.grade, term: e.term, name: e.name, average: round1(avg(scores)), total: scores.reduce((a, b) => a + b, 0), _d: e.exam_date || '' });
    }
    terms.sort((a, b) => a.year - b.year || a.term - b.term || a._d.localeCompare(b._d));

    const subjects = groupAvg(
      marks.filter((m) => yr(m)),
      (m) => `${yr(m).year}|${m.subject}`,
      (m) => ({ year: yr(m).year, grade: yr(m).grade, subject: m.subject })
    ).sort((a, b) => a.year - b.year || a.subject.localeCompare(b.subject));

    const sk = await Skill.find({ student_id: id }).lean();
    const skills = [];
    const g = new Map();
    for (const k of sk) {
      const y = years.get(String(k.academic_year_id));
      if (!y) continue;
      const key = `${y.year}|${k.skill}`;
      if (!g.has(key)) g.set(key, { skill: k.skill, year: y.year, v: [] });
      g.get(key).v.push(k.rating);
    }
    for (const x of g.values()) skills.push({ skill: x.skill, year: x.year, rating: round1(avg(x.v)) });

    res.json({ terms: terms.map(({ _d, ...t }) => t), subjects, skills });
  })
);

// Universal search
router.get(
  '/search',
  ah(async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json([]);
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const rows = await Student.find({ $or: [{ full_name: rx }, { admission_no: rx }, { name_with_initials: rx }] })
      .select('full_name admission_no status photo_path')
      .sort({ status: 1, full_name: 1 })
      .limit(10)
      .lean();
    res.json(clean(rows));
  })
);

export default router;
