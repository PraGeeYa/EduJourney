import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { Teacher } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Slow down password guessing
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { message: 'Too many attempts. Try again in 15 minutes.' } });

const sign = (t) =>
  jwt.sign({ id: String(t._id), email: t.email, name: t.full_name }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });

const safeEqual = (a, b) => {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};

function checkStrength(pw) {
  if (!pw || pw.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) throw new HttpError(400, 'Password must contain letters and numbers.');
}

router.post(
  '/login',
  loginLimiter,
  ah(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) throw new HttpError(400, 'Email and password are required.');
    const t = await Teacher.findOne({ email: String(email).toLowerCase().trim() });
    if (!t || !(await bcrypt.compare(password, t.password_hash))) throw new HttpError(401, 'Incorrect email or password.');
    res.json({ token: sign(t), teacher: { id: String(t._id), full_name: t.full_name, email: t.email } });
  })
);

// ---------- Teacher registration ----------
// Protected by the admin secret key (ADMIN_SECRET_KEY / RECOVERY_KEY in backend/.env),
// so strangers who open the website cannot create an account and see student data.
const adminKey = () => process.env.ADMIN_SECRET_KEY || process.env.RECOVERY_KEY;

router.post(
  '/register',
  loginLimiter,
  ah(async (req, res) => {
    const { full_name, email, password, admin_key } = req.body || {};
    if (!adminKey()) throw new HttpError(400, 'Registration is not configured on the server (ADMIN_SECRET_KEY is missing in backend/.env).');
    if (!safeEqual(admin_key || '', adminKey())) throw new HttpError(403, 'The admin secret key is incorrect.');
    if (!full_name || String(full_name).trim().length < 2) throw new HttpError(400, 'Please enter your full name.');
    const cleanEmail = String(email || '').toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new HttpError(400, 'Please enter a valid email address.');
    checkStrength(password);
    if (await Teacher.exists({ email: cleanEmail })) throw new HttpError(409, 'An account with this email already exists. Please log in.');

    const t = await Teacher.create({ full_name: String(full_name).trim(), email: cleanEmail, password_hash: await bcrypt.hash(password, 12) });
    // Logged in straight away
    res.status(201).json({ token: sign(t), teacher: { id: String(t._id), full_name: t.full_name, email: t.email } });
  })
);

router.get(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    const t = await Teacher.findById(req.teacher.id).select('full_name email');
    if (!t) throw new HttpError(401, 'Account not found');
    res.json({ id: String(t._id), full_name: t.full_name, email: t.email });
  })
);

router.put(
  '/profile',
  requireAuth,
  ah(async (req, res) => {
    const { full_name, email } = req.body;
    const t = await Teacher.findById(req.teacher.id);
    if (full_name) t.full_name = full_name;
    if (email) t.email = email.toLowerCase().trim();
    await t.save();
    res.json({ id: String(t._id), full_name: t.full_name, email: t.email });
  })
);

router.put(
  '/password',
  requireAuth,
  ah(async (req, res) => {
    const { current_password, new_password } = req.body;
    const t = await Teacher.findById(req.teacher.id);
    if (!t || !(await bcrypt.compare(current_password || '', t.password_hash))) throw new HttpError(400, 'Current password is incorrect.');
    checkStrength(new_password);
    t.password_hash = await bcrypt.hash(new_password, 12);
    await t.save();
    res.json({ ok: true });
  })
);

// Password recovery: the teacher proves ownership with the RECOVERY_KEY (or ADMIN_SECRET_KEY) from the server's .env file
router.post(
  '/recover',
  loginLimiter,
  ah(async (req, res) => {
    const { email, recovery_key, new_password } = req.body || {};
    const key = process.env.RECOVERY_KEY || process.env.ADMIN_SECRET_KEY;
    if (!key) throw new HttpError(400, 'Password recovery is not configured on the server.');
    const t = await Teacher.findOne({ email: String(email || '').toLowerCase().trim() });
    if (!t || !safeEqual(recovery_key || '', key)) throw new HttpError(400, 'Email or recovery key is incorrect.');
    checkStrength(new_password);
    t.password_hash = await bcrypt.hash(new_password, 12);
    await t.save();
    res.json({ ok: true, message: 'Password updated. You can now log in.' });
  })
);

export default router;
