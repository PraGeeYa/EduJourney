import mongoose from 'mongoose';
import { AcademicYear, Enrollment, Setting, Student } from '../models/index.js';
import { HttpError } from '../middleware/error.js';
import { DEFAULT_SETTINGS } from './defaults.js';

// Plain object from a lean() result: _id → id, ObjectIds → strings
export function clean(doc) {
  if (Array.isArray(doc)) return doc.map(clean);
  if (!doc || typeof doc !== 'object') return doc;
  const out = {};
  for (const [k, v] of Object.entries(doc)) {
    if (k === '_id') out.id = String(v);
    else if (v instanceof mongoose.Types.ObjectId) out[k] = String(v);
    else out[k] = v;
  }
  return out;
}

export const oid = (v) => {
  if (!mongoose.isValidObjectId(v)) throw new HttpError(400, 'Invalid id');
  return new mongoose.Types.ObjectId(String(v));
};

export async function getCurrentYear() {
  return clean(await AcademicYear.findOne({ is_current: true }).lean());
}

// Year id from ?yearId=… / body.academic_year_id, or the current academic year
export async function resolveYearId(req) {
  const fromReq = req.query?.yearId || req.body?.academic_year_id;
  if (fromReq) return String(oid(fromReq));
  const y = await getCurrentYear();
  if (!y) throw new HttpError(400, 'No academic year has been set up yet.');
  return y.id;
}

export async function getSettings() {
  const rows = await Setting.find().lean();
  const s = { ...DEFAULT_SETTINGS };
  for (const r of rows) s[r.key] = r.value;
  return s;
}

// Keep only allowed keys, convert '' to null
export function pick(body, fields) {
  const out = {};
  for (const f of fields) {
    if (body[f] !== undefined) out[f] = body[f] === '' ? null : body[f];
  }
  return out;
}

export function gradeFor(score) {
  if (score === null || score === undefined) return '-';
  if (score >= 75) return 'A';
  if (score >= 65) return 'B';
  if (score >= 50) return 'C';
  if (score >= 35) return 'S';
  return 'W';
}

const ROSTER_FIELDS = 'full_name admission_no date_of_birth gender photo_path status guardian_name guardian_phone';

// Students in a given academic year's class list
// (in the current year archived students are hidden; past years show everyone who was in the class)
export async function getRoster(yearId, extraFields = '') {
  const year = await AcademicYear.findById(yearId).lean();
  if (!year) return [];
  const enr = await Enrollment.find({ academic_year_id: yearId }).lean();
  const idx = new Map(enr.map((e) => [String(e.student_id), e.index_no]));
  const filter = { _id: { $in: enr.map((e) => e.student_id) } };
  if (year.is_current) filter.status = 'active';
  const students = await Student.find(filter).select(`${ROSTER_FIELDS} ${extraFields}`).lean();
  return clean(students)
    .map((s) => ({ ...s, index_no: idx.get(s.id) ?? null }))
    .sort((a, b) => (a.index_no ?? 1e9) - (b.index_no ?? 1e9) || a.full_name.localeCompare(b.full_name));
}

export async function nextIndexNo(yearId) {
  const last = await Enrollment.findOne({ academic_year_id: yearId }).sort({ index_no: -1 }).lean();
  return (last?.index_no || 0) + 1;
}

export const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
export const round1 = (v) => (v === null || v === undefined ? null : Math.round(v * 10) / 10);
export const todayStr = () => new Date().toLocaleDateString('en-CA');
export const addDays = (dateStr, n) => {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-CA');
};
