import { Router } from 'express';
import { Attendance } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { resolveYearId, getRoster, oid, todayStr, addDays } from '../utils/helpers.js';

const router = Router();
const STATUSES = ['present', 'absent', 'late', 'excused'];

const monthRange = (month) => {
  const [y, m] = month.split('-').map(Number);
  const end = new Date(y, m, 1).toLocaleDateString('en-CA');
  return { $gte: `${month}-01`, $lt: end };
};

// Class list with status for one day
router.get(
  '/',
  ah(async (req, res) => {
    const date = req.query.date || todayStr();
    const yearId = await resolveYearId(req);
    const roster = await getRoster(yearId);
    const rows = await Attendance.find({ academic_year_id: oid(yearId), date }).lean();
    const map = new Map(rows.map((a) => [String(a.student_id), a]));
    res.json({
      date,
      marked: rows.length > 0,
      students: roster.map((s) => ({ ...s, status: map.get(s.id)?.status || null, note: map.get(s.id)?.note || '' })),
    });
  })
);

// body: { date, records: [{ student_id, status, note }] }
router.put(
  '/',
  ah(async (req, res) => {
    const { date, records } = req.body;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Array.isArray(records)) throw new HttpError(400, 'Date and records are required');
    const yearId = oid(await resolveYearId(req));
    const ops = records.map((r) =>
      r.status
        ? {
            updateOne: {
              filter: { student_id: oid(r.student_id), date },
              update: { $set: { academic_year_id: yearId, status: STATUSES.includes(r.status) ? r.status : 'present', note: r.note || null } },
              upsert: true,
            },
          }
        : { deleteOne: { filter: { student_id: oid(r.student_id), date } } }
    );
    if (ops.length) await Attendance.bulkWrite(ops);
    res.json({ ok: true });
  })
);

// Per-student summary for a month (?month=YYYY-MM) or the whole year
router.get(
  '/summary',
  ah(async (req, res) => {
    const yearId = await resolveYearId(req);
    const q = { academic_year_id: oid(yearId) };
    if (req.query.month) q.date = monthRange(req.query.month);
    const roster = await getRoster(yearId);
    const rows = await Attendance.find(q).select('student_id date status').lean();
    const map = {};
    const days = new Set();
    for (const a of rows) {
      days.add(a.date);
      const k = String(a.student_id);
      map[k] ??= { present: 0, absent: 0, late: 0, excused: 0, total: 0 };
      map[k][a.status]++;
      map[k].total++;
    }
    res.json({
      schoolDays: days.size,
      students: roster.map((s) => {
        const a = map[s.id] || { present: 0, absent: 0, late: 0, excused: 0, total: 0 };
        return { ...s, ...a, percentage: a.total ? Math.round(((a.present + a.late) / a.total) * 100) : null };
      }),
    });
  })
);

// Daily totals for charts (?from=&to=, default last 30 days)
router.get(
  '/daily',
  ah(async (req, res) => {
    const yearId = await resolveYearId(req);
    const to = req.query.to || todayStr();
    const from = req.query.from || addDays(to, -30);
    const rows = await Attendance.aggregate([
      { $match: { academic_year_id: oid(yearId), date: { $gte: from, $lte: to } } },
      {
        $group: {
          _id: '$date',
          present: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $in: ['$status', ['absent', 'excused']] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    res.json(rows.map((r) => ({ date: r._id, present: r.present, absent: r.absent })));
  })
);

export default router;
