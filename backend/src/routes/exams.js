import { Router } from 'express';
import ExcelJS from 'exceljs';
import { AcademicYear, Exam, Mark } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { resolveYearId, getRoster, getSettings, gradeFor, clean, oid, round1, avg } from '../utils/helpers.js';
import { uploadMemory } from '../utils/upload.js';

const router = Router();

router.get(
  '/',
  ah(async (req, res) => {
    const yearId = oid(await resolveYearId(req));
    const exams = clean(await Exam.find({ academic_year_id: yearId }).lean());
    const counts = await Mark.aggregate([
      { $match: { exam_id: { $in: exams.map((e) => oid(e.id)) } } },
      { $group: { _id: { e: '$exam_id', s: '$student_id' } } },
      { $group: { _id: '$_id.e', n: { $sum: 1 } } },
    ]);
    const map = new Map(counts.map((c) => [String(c._id), c.n]));
    exams.sort((a, b) => a.term - b.term || (a.exam_date || '9').localeCompare(b.exam_date || '9') || String(a.created_at).localeCompare(String(b.created_at)));
    res.json(exams.map((e) => ({ ...e, students_marked: map.get(e.id) || 0 })));
  })
);

router.post(
  '/',
  ah(async (req, res) => {
    const { name, term, exam_date, max_marks } = req.body;
    if (!name || !term) throw new HttpError(400, 'Exam name and term are required');
    const yearId = await resolveYearId(req);
    const ex = await Exam.create({ academic_year_id: yearId, name, term, exam_date: exam_date || null, max_marks: max_marks || 100 });
    res.status(201).json(ex.toJSON());
  })
);

router.put(
  '/:id',
  ah(async (req, res) => {
    const { name, term, exam_date, max_marks } = req.body;
    const update = { exam_date: exam_date || null };
    if (name) update.name = name;
    if (term) update.term = term;
    if (max_marks) update.max_marks = max_marks;
    const ex = await Exam.findByIdAndUpdate(oid(req.params.id), update, { new: true, runValidators: true });
    if (!ex) throw new HttpError(404, 'Exam not found');
    res.json(ex.toJSON());
  })
);

router.delete(
  '/:id',
  ah(async (req, res) => {
    const id = oid(req.params.id);
    await Mark.deleteMany({ exam_id: id });
    await Exam.deleteOne({ _id: id });
    res.json({ ok: true });
  })
);

// Builds the full result sheet (totals, averages, ranks) for an exam
export async function buildResultSheet(examId) {
  const exDoc = await Exam.findById(oid(examId)).lean();
  if (!exDoc) throw new HttpError(404, 'Exam not found');
  const y = await AcademicYear.findById(exDoc.academic_year_id).lean();
  const exam = { ...clean(exDoc), year: y?.year, grade: y?.grade };
  const settings = await getSettings();
  const roster = await getRoster(exDoc.academic_year_id);
  const marks = await Mark.find({ exam_id: exDoc._id }).lean();

  // Subjects = settings subjects + any extra subject that already has marks
  const subjects = [...settings.subjects];
  for (const m of marks) if (!subjects.includes(m.subject)) subjects.push(m.subject);

  const byStudent = {};
  for (const m of marks) {
    const k = String(m.student_id);
    byStudent[k] ??= {};
    byStudent[k][m.subject] = m.absent ? 'AB' : m.score;
  }

  const students = roster.map((s) => {
    const sm = byStudent[s.id] || {};
    const nums = Object.values(sm).filter((v) => typeof v === 'number');
    const total = nums.reduce((a, b) => a + b, 0);
    return { ...s, marks: sm, total: nums.length ? total : null, average: nums.length ? round1(total / nums.length) : null, subjects_marked: nums.length };
  });

  // Ranking by total (ties share a rank)
  const ranked = students.filter((s) => s.total !== null).sort((a, b) => b.total - a.total);
  ranked.forEach((s, i) => (s.rank = i > 0 && s.total === ranked[i - 1].total ? ranked[i - 1].rank : i + 1));

  const subjectStats = subjects.map((sub) => {
    const vals = students.map((s) => s.marks[sub]).filter((v) => typeof v === 'number');
    return {
      subject: sub,
      average: round1(avg(vals)),
      highest: vals.length ? Math.max(...vals) : null,
      lowest: vals.length ? Math.min(...vals) : null,
      passed: vals.filter((v) => v >= settings.pass_mark).length,
      count: vals.length,
    };
  });

  return { exam, subjects, students, subjectStats, classAverage: round1(avg(students.map((s) => s.average).filter((v) => v !== null))) };
}

router.get('/:id/marks', ah(async (req, res) => res.json(await buildResultSheet(req.params.id))));

async function upsertMark(examId, studentId, subject, score, absent) {
  await Mark.updateOne(
    { exam_id: examId, student_id: oid(studentId), subject },
    { $set: { score: absent ? null : score, absent } },
    { upsert: true }
  );
}

// body: { marks: [{ student_id, subject, score, absent }] }   score null/'' removes the mark
router.put(
  '/:id/marks',
  ah(async (req, res) => {
    const examId = oid(req.params.id);
    const ex = await Exam.findById(examId).lean();
    if (!ex) throw new HttpError(404, 'Exam not found');
    const list = Array.isArray(req.body.marks) ? req.body.marks : [];

    // Validate everything first so nothing is half-saved
    const ops = list.map((m) => {
      const absent = !!m.absent;
      const score = m.score === '' || m.score === null || m.score === undefined ? null : Number(m.score);
      if (score !== null && (Number.isNaN(score) || score < 0 || score > ex.max_marks)) throw new HttpError(400, `Mark ${m.score} is not valid (must be 0–${ex.max_marks})`);
      return { ...m, absent, score };
    });
    for (const m of ops) {
      if (m.score === null && !m.absent) await Mark.deleteOne({ exam_id: examId, student_id: oid(m.student_id), subject: m.subject });
      else await upsertMark(examId, m.student_id, m.subject, m.score, m.absent);
    }
    res.json(await buildResultSheet(examId));
  })
);

// Excel export of the result sheet
router.get(
  '/:id/export',
  ah(async (req, res) => {
    const sheet = await buildResultSheet(req.params.id);
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Results');
    ws.addRow([`${sheet.exam.name} – Term ${sheet.exam.term} – Grade ${sheet.exam.grade} (${sheet.exam.year})`]).font = { bold: true, size: 14 };
    ws.addRow([]);
    const header = ws.addRow(['No', 'Admission No', 'Student Name', ...sheet.subjects, 'Total', 'Average', 'Rank']);
    header.font = { bold: true };
    header.eachCell((c) => (c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0E7FF' } }));
    for (const s of sheet.students) {
      ws.addRow([s.index_no, s.admission_no, s.full_name, ...sheet.subjects.map((sub) => s.marks[sub] ?? ''), s.total ?? '', s.average ?? '', s.rank ?? '']);
    }
    ws.addRow([]);
    ws.addRow(['', '', 'Subject average', ...sheet.subjectStats.map((x) => x.average ?? '')]).font = { italic: true };
    ws.columns.forEach((col, i) => (col.width = i === 2 ? 32 : 13));
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="results-exam-${sheet.exam.id}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  })
);

// Excel import: header row has "Admission No", then one column per subject
router.post(
  '/:id/import',
  uploadMemory.single('file'),
  ah(async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Please choose an Excel (.xlsx) file');
    const examId = oid(req.params.id);
    const ex = await Exam.findById(examId).lean();
    if (!ex) throw new HttpError(404, 'Exam not found');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(req.file.buffer);
    const ws = wb.worksheets[0];

    let headerRow = 1;
    for (let i = 1; i <= Math.min(ws.rowCount, 10); i++) {
      const vals = ws.getRow(i).values.map((v) => String(v ?? '').toLowerCase());
      if (vals.some((v) => v.includes('admission'))) {
        headerRow = i;
        break;
      }
    }
    const headers = [];
    ws.getRow(headerRow).eachCell((c, col) => (headers[col] = String(c.value ?? '').trim()));
    const admCol = headers.findIndex((h) => h && h.toLowerCase().includes('admission'));
    if (admCol < 0) throw new HttpError(400, 'Could not find an "Admission No" column');
    const settings = await getSettings();
    const subjectCols = headers
      .map((h, col) => ({ h, col }))
      .filter(({ h }) => h && settings.subjects.some((s) => s.toLowerCase() === h.toLowerCase()))
      .map(({ h, col }) => ({ col, subject: settings.subjects.find((s) => s.toLowerCase() === h.toLowerCase()) }));

    const roster = await getRoster(ex.academic_year_id);
    const byAdm = Object.fromEntries(roster.map((s) => [String(s.admission_no), s.id]));
    let saved = 0;
    const unknown = [];
    for (let i = headerRow + 1; i <= ws.rowCount; i++) {
      const row = ws.getRow(i);
      const adm = String(row.getCell(admCol).value ?? '').trim();
      if (!adm) continue;
      const sid = byAdm[adm];
      if (!sid) {
        unknown.push(adm);
        continue;
      }
      for (const { col, subject } of subjectCols) {
        let v = row.getCell(col).value;
        if (v && typeof v === 'object') v = v.result ?? v.text;
        if (v === null || v === undefined || v === '') continue;
        const absent = String(v).trim().toUpperCase() === 'AB';
        const score = absent ? null : Number(v);
        if (!absent && (Number.isNaN(score) || score < 0 || score > ex.max_marks)) continue;
        await upsertMark(examId, sid, subject, score, absent);
        saved++;
      }
    }
    res.json({ saved, unknown, subjects: subjectCols.map((s) => s.subject) });
  })
);

export { gradeFor };
export default router;
