import { Router } from 'express';
import { AcademicYear, Student } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { pick, resolveYearId, clean, oid } from './helpers.js';

/**
 * Builds a standard REST router (list / get / create / update / delete) for a Mongoose model.
 *
 * options:
 *  model       – Mongoose model
 *  fields      – fields the teacher may write
 *  yearScoped  – documents have academic_year_id
 *  hasStudent  – documents have student_id (student name is added to lists)
 *  sort        – Mongo sort for lists
 *  filters     – query-string filters that map directly to fields
 *  searchCols  – fields searched by ?search=
 *  sortByStudent – sort lists by student name
 */
export function crudRouter({ model, fields, yearScoped = true, hasStudent = false, sort = { _id: -1 }, filters = [], searchCols = [], sortByStudent = false }) {
  const router = Router();
  const writable = [...fields, ...(yearScoped ? ['academic_year_id'] : []), ...(hasStudent ? ['student_id'] : [])];

  router.get(
    '/',
    ah(async (req, res) => {
      const q = {};
      if (hasStudent && req.query.studentId) {
        q.student_id = oid(req.query.studentId);
        // Student history across all years unless a year is requested
        if (yearScoped && req.query.yearId) q.academic_year_id = oid(req.query.yearId);
      } else if (yearScoped && req.query.allYears !== 'true') {
        q.academic_year_id = oid(await resolveYearId(req));
      }
      for (const f of filters) if (req.query[f]) q[f] = /^\d+$/.test(req.query[f]) && model.schema.path(f)?.instance === 'Number' ? Number(req.query[f]) : req.query[f];
      if (req.query.from || req.query.to) {
        q.date = {};
        if (req.query.from) q.date.$gte = req.query.from;
        if (req.query.to) q.date.$lte = req.query.to;
      }
      if (req.query.search && searchCols.length) {
        const rx = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        q.$or = searchCols.map((c) => ({ [c]: rx }));
      }

      let rows = clean(await model.find(q).sort(sort).lean());

      if (hasStudent && rows.length) {
        const students = await Student.find({ _id: { $in: [...new Set(rows.map((r) => r.student_id))] } })
          .select('full_name admission_no')
          .lean();
        const map = new Map(students.map((s) => [String(s._id), s]));
        rows = rows
          .filter((r) => map.has(r.student_id))
          .map((r) => ({ ...r, student_name: map.get(r.student_id).full_name, admission_no: map.get(r.student_id).admission_no }));
        if (sortByStudent) rows.sort((a, b) => a.student_name.localeCompare(b.student_name));
      }
      if (yearScoped && rows.length) {
        const years = new Map((await AcademicYear.find().lean()).map((y) => [String(y._id), y]));
        rows = rows.map((r) => ({ ...r, year: years.get(r.academic_year_id)?.year ?? null, grade: years.get(r.academic_year_id)?.grade ?? null }));
      }
      res.json(rows);
    })
  );

  router.get(
    '/:id',
    ah(async (req, res) => {
      const doc = await model.findById(oid(req.params.id)).lean();
      if (!doc) throw new HttpError(404, 'Record not found');
      res.json(clean(doc));
    })
  );

  router.post(
    '/',
    ah(async (req, res) => {
      const data = pick(req.body, writable);
      if (yearScoped && !data.academic_year_id) data.academic_year_id = await resolveYearId(req);
      const doc = await model.create(data);
      res.status(201).json(doc.toJSON());
    })
  );

  router.put(
    '/:id',
    ah(async (req, res) => {
      const data = pick(req.body, writable);
      const doc = await model.findByIdAndUpdate(oid(req.params.id), data, { new: true, runValidators: true });
      if (!doc) throw new HttpError(404, 'Record not found');
      res.json(doc.toJSON());
    })
  );

  router.delete(
    '/:id',
    ah(async (req, res) => {
      const r = await model.deleteOne({ _id: oid(req.params.id) });
      if (!r.deletedCount) throw new HttpError(404, 'Record not found');
      res.json({ ok: true });
    })
  );

  return router;
}
