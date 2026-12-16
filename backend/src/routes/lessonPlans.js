import { LessonPlan } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { crudRouter } from '../utils/crud.js';
import { oid, clean } from '../utils/helpers.js';
import { uploadFile } from '../utils/upload.js';

export const LESSON_FIELDS = [
  'date', 'subject', 'duration', 'unit', 'competency', 'learning_outcome', 'resources', 'methods',
  'intro_activities', 'practice_activities', 'assessment_activity', 'remedial_activities',
  'feed_forward', 'consolidation_activity', 'annex', 'principal_remarks', 'status',
];

// List (?yearId, ?subject, ?from, ?to, ?search), get, create, update, delete
const router = crudRouter({
  model: LessonPlan,
  fields: LESSON_FIELDS,
  sort: { date: -1, _id: -1 },
  filters: ['subject', 'status'],
  searchCols: ['subject', 'unit', 'competency', 'learning_outcome'],
});

// Subjects already used (for the subject dropdown)
router.get(
  '/meta/subjects',
  ah(async (req, res) => res.json((await LessonPlan.distinct('subject')).filter(Boolean).sort()))
);

// Attach a picture / worksheet to the ඇමුණුම (annex) box
router.post(
  '/:id/annex',
  uploadFile.single('file'),
  ah(async (req, res) => {
    if (!req.file) throw new HttpError(400, 'No file uploaded');
    const p = await LessonPlan.findByIdAndUpdate(oid(req.params.id), { annex_image: req.file.filename }, { new: true });
    if (!p) throw new HttpError(404, 'Lesson plan not found');
    res.json(p.toJSON());
  })
);

router.delete(
  '/:id/annex',
  ah(async (req, res) => {
    const p = await LessonPlan.findByIdAndUpdate(oid(req.params.id), { annex_image: null }, { new: true }).lean();
    if (!p) throw new HttpError(404, 'Lesson plan not found');
    res.json(clean(p));
  })
);

export default router;
