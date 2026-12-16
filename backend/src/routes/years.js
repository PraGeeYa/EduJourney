import { Router } from 'express';
import { AcademicYear, Attendance, Enrollment, Exam, Student } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { clean, oid } from '../utils/helpers.js';

const router = Router();

router.get(
  '/',
  ah(async (req, res) => {
    const years = clean(await AcademicYear.find().sort({ year: 1 }).lean());
    const counts = await Enrollment.aggregate([{ $group: { _id: '$academic_year_id', n: { $sum: 1 } } }]);
    const map = new Map(counts.map((c) => [String(c._id), c.n]));
    res.json(years.map((y) => ({ ...y, student_count: map.get(y.id) || 0 })));
  })
);

router.post(
  '/',
  ah(async (req, res) => {
    const { year, grade, class_name } = req.body;
    if (!year || !grade) throw new HttpError(400, 'Year and grade are required');
    const y = await AcademicYear.create({ year, grade, class_name: class_name || 'A' });
    res.status(201).json(y.toJSON());
  })
);

router.put(
  '/:id',
  ah(async (req, res) => {
    const update = {};
    if (req.body.grade) update.grade = req.body.grade;
    if (req.body.class_name) update.class_name = req.body.class_name;
    const y = await AcademicYear.findByIdAndUpdate(oid(req.params.id), update, { new: true, runValidators: true });
    if (!y) throw new HttpError(404, 'Year not found');
    res.json(y.toJSON());
  })
);

async function setCurrent(id) {
  await AcademicYear.updateMany({ _id: { $ne: id } }, { is_current: false });
  await AcademicYear.updateOne({ _id: id }, { is_current: true });
}

router.post(
  '/:id/current',
  ah(async (req, res) => {
    const id = oid(req.params.id);
    if (!(await AcademicYear.exists({ _id: id }))) throw new HttpError(404, 'Year not found');
    await setCurrent(id);
    res.json({ ok: true });
  })
);

router.delete(
  '/:id',
  ah(async (req, res) => {
    const id = oid(req.params.id);
    const y = await AcademicYear.findById(id).lean();
    if (!y) throw new HttpError(404, 'Year not found');
    if (y.is_current) throw new HttpError(400, 'You cannot delete the current academic year.');
    if ((await Exam.exists({ academic_year_id: id })) || (await Attendance.exists({ academic_year_id: id })))
      throw new HttpError(400, 'This year already has marks or attendance. It cannot be deleted.');
    await Enrollment.deleteMany({ academic_year_id: id });
    await AcademicYear.deleteOne({ _id: id });
    res.json({ ok: true });
  })
);

// ---------- Grade promotion ----------
// body: { fromYearId, toYear, toGrade, studentIds: [..], archiveOthers: bool }
router.post(
  '/promote',
  ah(async (req, res) => {
    const { fromYearId, toYear, toGrade, studentIds = [], archiveOthers = false } = req.body;
    if (!fromYearId || !toYear || !toGrade) throw new HttpError(400, 'Source year, new year and new grade are required');
    if (!studentIds.length) throw new HttpError(400, 'Select at least one student to promote');
    const fromId = oid(fromYearId);

    let y = await AcademicYear.findOne({ year: toYear });
    if (y && String(y._id) === String(fromId)) throw new HttpError(400, 'The new year must be different from the current one');
    if (!y) y = await AcademicYear.create({ year: toYear, grade: toGrade });

    const prev = await Enrollment.find({ academic_year_id: fromId }).lean();
    const idx = new Map(prev.map((e) => [String(e.student_id), e.index_no]));
    let promoted = 0;
    for (const sid of studentIds) {
      const r = await Enrollment.updateOne(
        { student_id: oid(sid), academic_year_id: y._id },
        { $setOnInsert: { student_id: oid(sid), academic_year_id: y._id, index_no: idx.get(String(sid)) ?? null } },
        { upsert: true }
      );
      promoted += r.upsertedCount;
    }
    let archived = 0;
    if (archiveOthers) {
      const keep = new Set(studentIds.map(String));
      const others = prev.map((e) => e.student_id).filter((id) => !keep.has(String(id)));
      if (others.length) archived = (await Student.updateMany({ _id: { $in: others } }, { status: 'archived', archived_reason: 'Not promoted' })).modifiedCount;
    }
    await setCurrent(y._id);
    res.json({ year: { ...y.toJSON(), is_current: true }, promoted, archived });
  })
);

// Archive a whole batch (e.g. after Grade 5 finishes)
router.post(
  '/:id/archive-batch',
  ah(async (req, res) => {
    const ids = (await Enrollment.find({ academic_year_id: oid(req.params.id) }).lean()).map((e) => e.student_id);
    const r = await Student.updateMany({ _id: { $in: ids }, status: 'active' }, { status: 'archived', archived_reason: req.body.reason || 'Batch completed' });
    res.json({ archived: r.modifiedCount });
  })
);

export default router;
