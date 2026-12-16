import { Router } from 'express';
import ExcelJS from 'exceljs';
import {
  AcademicYear, Student, Enrollment, Mark, Exam, Attendance, Skill, Strength, ImprovementPlan, Behaviour, Achievement,
  StudentNote, ParentMeeting, Portfolio, deleteStudentCascade,
} from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { pick, resolveYearId, clean, oid, getRoster, nextIndexNo } from '../utils/helpers.js';
import { uploadFile, uploadMemory } from '../utils/upload.js';

const router = Router();

export const STUDENT_FIELDS = [
  'admission_no', 'full_name', 'name_with_initials', 'date_of_birth', 'gender', 'address', 'religion',
  'nationality', 'birth_cert_no', 'blood_group', 'medical_notes', 'special_needs', 'previous_school',
  'admission_date', 'guardian_name', 'guardian_relation', 'guardian_phone', 'guardian_phone2',
  'guardian_email', 'guardian_occupation', 'father_name', 'mother_name', 'emergency_contact',
];

const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const byId = (arr) => new Map(arr.map((x) => [String(x._id ?? x.id), x]));

// GET /api/students?yearId=&search=&status=active|archived|all
router.get(
  '/',
  ah(async (req, res) => {
    const status = req.query.status || 'active';
    const search = (req.query.search || '').trim();
    const match = (s) => !search || new RegExp(escapeRx(search), 'i').test(s.full_name) || new RegExp(escapeRx(search), 'i').test(s.admission_no);

    if (status === 'active') {
      const yearId = await resolveYearId(req);
      const roster = await getRoster(yearId, STUDENT_FIELDS.join(' '));
      return res.json(roster.filter(match).sort((a, b) => a.full_name.localeCompare(b.full_name)));
    }

    const filter = status === 'all' ? {} : { status };
    const students = clean(await Student.find(filter).sort({ full_name: 1 }).lean()).filter(match);
    const enr = await Enrollment.find({ student_id: { $in: students.map((s) => s.id) } }).lean();
    const years = byId(await AcademicYear.find().lean());
    res.json(
      students.map((s) => ({
        ...s,
        index_no: null,
        history: enr
          .filter((e) => String(e.student_id) === s.id)
          .map((e) => years.get(String(e.academic_year_id)))
          .filter(Boolean)
          .sort((a, b) => a.year - b.year)
          .map((y) => `Grade ${y.grade} (${y.year})`)
          .join(', '),
      }))
    );
  })
);

// Full profile with three-year history
router.get(
  '/:id',
  ah(async (req, res, next) => {
    if (req.params.id === 'import') return next();
    const id = oid(req.params.id);
    const s = await Student.findById(id).lean();
    if (!s) throw new HttpError(404, 'Student not found');

    const yearsAll = byId(await AcademicYear.find().lean());
    const yinfo = (yid) => {
      const y = yearsAll.get(String(yid));
      return { year: y?.year ?? null, grade: y?.grade ?? null };
    };

    const [enr, marks, att, skills, strengths, plans, behaviour, achievements, notes, meetings, portfolio] = await Promise.all([
      Enrollment.find({ student_id: id }).lean(),
      Mark.find({ student_id: id }).lean(),
      Attendance.find({ student_id: id }).select('academic_year_id status').lean(),
      Skill.find({ student_id: id }).lean(),
      Strength.find({ student_id: id }).sort({ created_at: -1 }).lean(),
      ImprovementPlan.find({ student_id: id }).sort({ created_at: -1 }).lean(),
      Behaviour.find({ student_id: id }).sort({ date: -1 }).lean(),
      Achievement.find({ student_id: id }).sort({ date: -1 }).lean(),
      StudentNote.find({ student_id: id }).sort({ created_at: -1 }).lean(),
      ParentMeeting.find({ student_id: id }).sort({ date: -1 }).lean(),
      Portfolio.find({ student_id: id }).sort({ created_at: -1 }).lean(),
    ]);

    const years = enr
      .map((e) => ({ ...clean(yearsAll.get(String(e.academic_year_id)) || {}), index_no: e.index_no }))
      .filter((y) => y.id)
      .sort((a, b) => a.year - b.year);

    const exams = byId(await Exam.find({ _id: { $in: [...new Set(marks.map((m) => String(m.exam_id)))] } }).lean());
    const markRows = marks
      .map((m) => {
        const ex = exams.get(String(m.exam_id));
        if (!ex) return null;
        return { exam_id: String(ex._id), name: ex.name, term: ex.term, max_marks: ex.max_marks, ...yinfo(ex.academic_year_id), subject: m.subject, score: m.score, absent: m.absent, _d: ex.exam_date || '' };
      })
      .filter(Boolean)
      .sort((a, b) => a.year - b.year || a.term - b.term || a._d.localeCompare(b._d) || a.exam_id.localeCompare(b.exam_id) || a.subject.localeCompare(b.subject))
      .map(({ _d, ...r }) => r);

    const attByYear = {};
    for (const a of att) {
      const k = String(a.academic_year_id);
      attByYear[k] ??= { ...yinfo(k), present: 0, absent: 0, total: 0 };
      attByYear[k].total++;
      if (a.status === 'present' || a.status === 'late') attByYear[k].present++;
      if (a.status === 'absent') attByYear[k].absent++;
    }

    res.json({
      ...clean(s),
      years,
      marks: markRows,
      attendance: Object.values(attByYear).sort((a, b) => a.year - b.year),
      skills: clean(skills)
        .map((k) => ({ ...k, ...yinfo(k.academic_year_id) }))
        .sort((a, b) => a.year - b.year || (a.term || 0) - (b.term || 0) || a.skill.localeCompare(b.skill)),
      strengths: clean(strengths),
      plans: clean(plans),
      behaviour: clean(behaviour),
      achievements: clean(achievements),
      notes: clean(notes),
      meetings: clean(meetings),
      portfolio: clean(portfolio),
    });
  })
);

router.post(
  '/',
  ah(async (req, res) => {
    const data = pick(req.body, STUDENT_FIELDS);
    if (!data.admission_no || !data.full_name) throw new HttpError(400, 'Admission number and full name are required.');
    const yearId = await resolveYearId(req);
    const s = await Student.create(data);
    try {
      await Enrollment.create({ student_id: s._id, academic_year_id: yearId, index_no: await nextIndexNo(yearId) });
    } catch (e) {
      await Student.deleteOne({ _id: s._id });
      throw e;
    }
    res.status(201).json(s.toJSON());
  })
);

router.put(
  '/:id',
  ah(async (req, res) => {
    const data = pick(req.body, STUDENT_FIELDS);
    const s = await Student.findByIdAndUpdate(oid(req.params.id), data, { new: true, runValidators: true });
    if (!s) throw new HttpError(404, 'Student not found');
    res.json(s.toJSON());
  })
);

// Archive (student left / batch finished) – data is kept
router.post(
  '/:id/archive',
  ah(async (req, res) => {
    const s = await Student.findByIdAndUpdate(oid(req.params.id), { status: 'archived', archived_reason: req.body.reason || null }, { new: true });
    if (!s) throw new HttpError(404, 'Student not found');
    res.json(s.toJSON());
  })
);

// Restore into the current (or given) year
router.post(
  '/:id/restore',
  ah(async (req, res) => {
    const id = oid(req.params.id);
    const yearId = await resolveYearId(req);
    await Student.updateOne({ _id: id }, { status: 'active', archived_reason: null });
    if (!(await Enrollment.exists({ student_id: id, academic_year_id: yearId })))
      await Enrollment.create({ student_id: id, academic_year_id: yearId, index_no: await nextIndexNo(yearId) });
    res.json({ ok: true });
  })
);

// Permanent delete (only allowed for archived students)
router.delete(
  '/:id',
  ah(async (req, res) => {
    const s = await Student.findById(oid(req.params.id)).lean();
    if (!s || s.status === 'active') throw new HttpError(400, 'Archive the student first. Only archived students can be deleted permanently.');
    await deleteStudentCascade(s._id);
    res.json({ ok: true });
  })
);

router.post(
  '/:id/photo',
  uploadFile.single('photo'),
  ah(async (req, res) => {
    if (!req.file) throw new HttpError(400, 'No photo uploaded');
    const s = await Student.findByIdAndUpdate(oid(req.params.id), { photo_path: req.file.filename }, { new: true });
    if (!s) throw new HttpError(404, 'Student not found');
    res.json({ photo_path: s.photo_path });
  })
);

// Digital portfolio upload
router.post(
  '/:id/portfolio',
  uploadFile.single('file'),
  ah(async (req, res) => {
    if (!req.file) throw new HttpError(400, 'No file uploaded');
    const yearId = await resolveYearId(req);
    const p = await Portfolio.create({
      student_id: oid(req.params.id),
      academic_year_id: yearId,
      title: req.body.title || req.file.originalname,
      category: req.body.category || null,
      file_path: req.file.filename,
    });
    res.status(201).json(p.toJSON());
  })
);

router.delete(
  '/:id/portfolio/:itemId',
  ah(async (req, res) => {
    await Portfolio.deleteOne({ _id: oid(req.params.itemId), student_id: oid(req.params.id) });
    res.json({ ok: true });
  })
);

// ---------- Excel import ----------
router.get(
  '/import/template',
  ah(async (req, res) => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Students');
    ws.columns = STUDENT_FIELDS.map((f) => ({ header: f, key: f, width: 20 }));
    ws.addRow({ admission_no: '1001', full_name: 'Example Student Name', date_of_birth: '2019-05-14', gender: 'Female', guardian_name: 'Parent Name', guardian_phone: '0771234567' });
    ws.getRow(1).font = { bold: true };
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="student-import-template.xlsx"');
    await wb.xlsx.write(res);
    res.end();
  })
);

const cellValue = (v) => {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') return String(v.text ?? v.result ?? (v.richText ? v.richText.map((t) => t.text).join('') : '')).trim() || null;
  return String(v).trim() || null;
};

router.post(
  '/import',
  uploadMemory.single('file'),
  ah(async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Please choose an Excel (.xlsx) file');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(req.file.buffer);
    const ws = wb.worksheets[0];
    const headers = [];
    ws.getRow(1).eachCell((c, col) => (headers[col] = String(c.value || '').trim().toLowerCase().replace(/\s+/g, '_')));
    const yearId = await resolveYearId(req);
    let added = 0;
    const skipped = [];
    let index = await nextIndexNo(yearId);

    for (let i = 2; i <= ws.rowCount; i++) {
      const rec = {};
      ws.getRow(i).eachCell((cell, col) => {
        if (headers[col] && STUDENT_FIELDS.includes(headers[col])) rec[headers[col]] = cellValue(cell.value);
      });
      if (!rec.admission_no || !rec.full_name) continue;
      if (rec.gender) rec.gender = /^f/i.test(rec.gender) ? 'Female' : /^m/i.test(rec.gender) ? 'Male' : null;
      for (const d of ['date_of_birth', 'admission_date']) if (rec[d] && !/^\d{4}-\d{2}-\d{2}$/.test(rec[d])) rec[d] = null;
      if (await Student.exists({ admission_no: rec.admission_no })) {
        skipped.push(rec.admission_no);
        continue;
      }
      try {
        const s = await Student.create(rec);
        await Enrollment.create({ student_id: s._id, academic_year_id: yearId, index_no: index++ });
        added++;
      } catch {
        skipped.push(rec.admission_no);
      }
    }
    res.json({ added, skipped });
  })
);

export default router;
