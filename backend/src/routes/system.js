import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';
import { BACKUP_MODELS, Setting } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { getSettings } from '../utils/helpers.js';
import { DEFAULT_SETTINGS } from '../utils/defaults.js';
import { uploadMemory, UPLOAD_DIR } from '../utils/upload.js';

const router = Router();

// ---------- Settings ----------
router.get('/settings', ah(async (req, res) => res.json(await getSettings())));

router.put(
  '/settings',
  ah(async (req, res) => {
    const allowed = Object.keys(DEFAULT_SETTINGS);
    for (const [key, value] of Object.entries(req.body || {})) {
      if (!allowed.includes(key)) continue;
      await Setting.updateOne({ key }, { $set: { key, value } }, { upsert: true });
    }
    res.json(await getSettings());
  })
);

// ---------- Private files (photos, certificates, portfolio) ----------
router.get('/files/:name', (req, res) => {
  const name = path.basename(req.params.name);
  const file = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(file)) return res.status(404).json({ message: 'File not found' });
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.sendFile(file);
});

// ---------- Backup & restore ----------
// The teacher account is NOT included, so restoring never changes the login.
router.get(
  '/backup',
  ah(async (req, res) => {
    const data = {};
    for (const [name, model] of Object.entries(BACKUP_MODELS)) data[name] = await model.find().lean();
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="edujourney-backup-${stamp}.json"`);
    res.send(JSON.stringify({ app: 'EduJourney', version: 2, database: 'mongodb', created_at: new Date().toISOString(), data }));
  })
);

// Accepts backups from this MongoDB version (_id) and from the earlier PostgreSQL version (numeric id)
function convertLegacy(data) {
  const maps = {}; // table → (old numeric id → new ObjectId)
  const idFor = (table, old) => {
    if (old === null || old === undefined) return old;
    maps[table] ??= new Map();
    if (!maps[table].has(String(old))) maps[table].set(String(old), new mongoose.Types.ObjectId());
    return maps[table].get(String(old));
  };
  const refs = {
    student_id: 'students', academic_year_id: 'academic_years', exam_id: 'exams', homework_id: 'homework', paper_id: 'scholarship_papers',
  };
  const out = {};
  for (const [table, rows] of Object.entries(data)) {
    out[table] = (rows || []).map((row) => {
      const r = { ...row };
      if ('id' in r && !('_id' in r)) {
        r._id = idFor(table, r.id);
        delete r.id;
      }
      for (const [field, target] of Object.entries(refs)) if (typeof r[field] === 'number') r[field] = idFor(target, r[field]);
      for (const k of Object.keys(r)) if (/^(date|date_of_birth|admission_date|exam_date|assigned_date|due_date|paper_date|review_date|follow_up_date|start_date|end_date)$/.test(k) && typeof r[k] === 'string') r[k] = r[k].slice(0, 10);
      return r;
    });
  }
  return out;
}

router.post(
  '/restore',
  uploadMemory.single('file'),
  ah(async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Please choose a backup (.json) file');
    let backup;
    try {
      backup = JSON.parse(req.file.buffer.toString('utf8'));
    } catch {
      throw new HttpError(400, 'This file is not a valid backup');
    }
    if (backup.app !== 'EduJourney' || !backup.data) throw new HttpError(400, 'This file is not an EduJourney backup');
    const data = convertLegacy(backup.data);

    // Check every document before deleting anything
    for (const [name, model] of Object.entries(BACKUP_MODELS)) {
      for (const row of data[name] || []) {
        const err = new model(row).validateSync();
        if (err) throw new HttpError(400, `Backup has an invalid record in "${name}": ${Object.keys(err.errors)[0]}`);
      }
    }

    const counts = {};
    for (const [name, model] of Object.entries(BACKUP_MODELS)) {
      await model.deleteMany({});
      const rows = data[name] || [];
      if (rows.length) await model.insertMany(rows, { ordered: false });
      counts[name] = rows.length;
    }
    res.json({ ok: true, counts });
  })
);

export default router;
