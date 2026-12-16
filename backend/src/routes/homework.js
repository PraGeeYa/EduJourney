import { Homework, HomeworkStatus } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { crudRouter } from '../utils/crud.js';
import { getRoster, oid, clean } from '../utils/helpers.js';

const router = crudRouter({
  model: Homework,
  fields: ['subject', 'title', 'description', 'assigned_date', 'due_date'],
  sort: { assigned_date: -1, _id: -1 },
  filters: ['subject'],
  searchCols: ['title', 'subject'],
});

// Completion summary for each homework
router.get(
  '/summary/all',
  ah(async (req, res) => {
    const rows = await HomeworkStatus.aggregate([
      {
        $group: {
          _id: '$homework_id',
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
          not_submitted: { $sum: { $cond: [{ $eq: ['$status', 'not_submitted'] }, 1, 0] } },
        },
      },
    ]);
    res.json(Object.fromEntries(rows.map((x) => [String(x._id), { homework_id: String(x._id), completed: x.completed, late: x.late, not_submitted: x.not_submitted }])));
  })
);

router.get(
  '/:id/status',
  ah(async (req, res) => {
    const hw = await Homework.findById(oid(req.params.id)).lean();
    if (!hw) throw new HttpError(404, 'Homework not found');
    const roster = await getRoster(hw.academic_year_id);
    const st = await HomeworkStatus.find({ homework_id: hw._id }).lean();
    const map = new Map(st.map((x) => [String(x.student_id), x.status]));
    res.json({ homework: clean(hw), students: roster.map((s) => ({ ...s, status: map.get(s.id) || 'pending' })) });
  })
);

// body: { records: [{ student_id, status }] }
router.put(
  '/:id/status',
  ah(async (req, res) => {
    const hwId = oid(req.params.id);
    const ops = (req.body.records || []).map((r) => ({
      updateOne: {
        filter: { homework_id: hwId, student_id: oid(r.student_id) },
        update: { $set: { status: ['pending', 'completed', 'late', 'not_submitted'].includes(r.status) ? r.status : 'pending' } },
        upsert: true,
      },
    }));
    if (ops.length) await HomeworkStatus.bulkWrite(ops);
    res.json({ ok: true });
  })
);

export default router;
