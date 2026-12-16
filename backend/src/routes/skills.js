import { Skill } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { crudRouter } from '../utils/crud.js';
import { resolveYearId, oid } from '../utils/helpers.js';

const router = crudRouter({
  model: Skill,
  hasStudent: true,
  fields: ['term', 'skill', 'rating', 'comment'],
  filters: ['term', 'skill'],
  sort: { skill: 1 },
  sortByStudent: true,
});

// Whole-class skill grid for one term: { term, ratings: [{ student_id, skill, rating }] }
router.put(
  '/bulk/save',
  ah(async (req, res) => {
    const term = parseInt(req.body.term, 10);
    if (!term) throw new HttpError(400, 'Term is required');
    const yearId = oid(await resolveYearId(req));
    const ratings = req.body.ratings || [];
    const ops = [];
    for (const r of ratings) {
      const filter = { student_id: oid(r.student_id), academic_year_id: yearId, term, skill: r.skill };
      const rating = Number(r.rating) || 0;
      if (rating < 0 || rating > 5) throw new HttpError(400, 'Ratings must be between 1 and 5');
      ops.push({ deleteMany: { filter } });
      if (rating) ops.push({ insertOne: { document: { ...filter, rating, comment: r.comment || null } } });
    }
    if (ops.length) await Skill.bulkWrite(ops);
    res.json({ ok: true, saved: ratings.length });
  })
);

export default router;
