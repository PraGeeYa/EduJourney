import { ScholarshipPaper, ScholarshipScore } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { crudRouter } from '../utils/crud.js';
import { getRoster, resolveYearId, oid, clean } from '../utils/helpers.js';

// Grade 5 Scholarship practice papers (Paper I + Paper II, each out of 100)
const router = crudRouter({
  model: ScholarshipPaper,
  fields: ['title', 'paper_date'],
  sort: { paper_date: 1, _id: 1 },
});

router.get(
  '/:id/scores',
  ah(async (req, res) => {
    const p = await ScholarshipPaper.findById(oid(req.params.id)).lean();
    if (!p) throw new HttpError(404, 'Paper not found');
    const roster = await getRoster(p.academic_year_id);
    const sc = await ScholarshipScore.find({ paper_id: p._id }).lean();
    const map = new Map(sc.map((x) => [String(x.student_id), x]));
    const students = roster.map((s) => {
      const m = map.get(s.id) || {};
      const total = m.paper1 != null || m.paper2 != null ? (m.paper1 || 0) + (m.paper2 || 0) : null;
      return { ...s, paper1: m.paper1 ?? null, paper2: m.paper2 ?? null, total };
    });
    const ranked = students.filter((s) => s.total !== null).sort((a, b) => b.total - a.total);
    ranked.forEach((s, i) => (s.rank = i > 0 && s.total === ranked[i - 1].total ? ranked[i - 1].rank : i + 1));
    res.json({ paper: clean(p), students });
  })
);

router.put(
  '/:id/scores',
  ah(async (req, res) => {
    const paperId = oid(req.params.id);
    const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
    const list = (req.body.scores || []).map((s) => ({ student_id: oid(s.student_id), paper1: num(s.paper1), paper2: num(s.paper2) }));
    for (const s of list)
      for (const v of [s.paper1, s.paper2]) if (v !== null && (Number.isNaN(v) || v < 0 || v > 100)) throw new HttpError(400, 'Scores must be between 0 and 100');
    const ops = list.map((s) =>
      s.paper1 === null && s.paper2 === null
        ? { deleteOne: { filter: { paper_id: paperId, student_id: s.student_id } } }
        : { updateOne: { filter: { paper_id: paperId, student_id: s.student_id }, update: { $set: { paper1: s.paper1, paper2: s.paper2 } }, upsert: true } }
    );
    if (ops.length) await ScholarshipScore.bulkWrite(ops);
    res.json({ ok: true });
  })
);

// Progress across all practice papers for each student
router.get(
  '/progress/all',
  ah(async (req, res) => {
    const yearId = await resolveYearId(req);
    const papers = clean(await ScholarshipPaper.find({ academic_year_id: oid(yearId) }).sort({ paper_date: 1, _id: 1 }).lean());
    const roster = await getRoster(yearId);
    const sc = await ScholarshipScore.find({ paper_id: { $in: papers.map((p) => oid(p.id)) } }).lean();
    const map = {};
    for (const s of sc) (map[String(s.student_id)] ??= {})[String(s.paper_id)] = (s.paper1 || 0) + (s.paper2 || 0);
    res.json({
      papers,
      students: roster.map((s) => {
        const totals = papers.map((p) => map[s.id]?.[p.id] ?? null);
        const vals = totals.filter((v) => v !== null);
        return { ...s, totals, average: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null };
      }),
    });
  })
);

export default router;
