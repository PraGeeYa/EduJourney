import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/error.js';
import { crudRouter } from './utils/crud.js';
import { connectDB } from './db/connection.js';
import { Strength, ImprovementPlan, Behaviour, Achievement, ParentMeeting, StudentNote, Diary, Event, Timetable } from './models/index.js';

import authRoutes from './routes/auth.js';
import studentRoutes from './routes/students.js';
import yearRoutes from './routes/years.js';
import examRoutes from './routes/exams.js';
import attendanceRoutes from './routes/attendance.js';
import homeworkRoutes from './routes/homework.js';
import scholarshipRoutes from './routes/scholarship.js';
import dashboardRoutes from './routes/dashboard.js';
import analyticsRoutes from './routes/analytics.js';
import reportRoutes from './routes/reports.js';
import systemRoutes from './routes/system.js';
import skillRoutes from './routes/skills.js';
import lessonPlanRoutes from './routes/lessonPlans.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET is missing or too short in backend/.env');
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' }, contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ ok: true, app: 'EduJourney' }));
app.use('/api/auth', authRoutes);

// Everything below requires the teacher to be logged in
const api = express.Router();
api.use(requireAuth);

api.use('/dashboard', dashboardRoutes);
api.use('/students', studentRoutes);
api.use('/years', yearRoutes);
api.use('/exams', examRoutes);
api.use('/attendance', attendanceRoutes);
api.use('/homework', homeworkRoutes);
api.use('/scholarship', scholarshipRoutes);
api.use('/analytics', analyticsRoutes);
api.use('/reports', reportRoutes);
api.use('/', systemRoutes);

// Simple record modules
const sNameDesc = { date: -1, _id: -1 };
api.use('/skills', skillRoutes);
api.use('/lesson-plans', lessonPlanRoutes);
api.use('/strengths', crudRouter({ model: Strength, hasStudent: true, fields: ['type', 'area', 'description'], filters: ['type'], searchCols: ['area'], sortByStudent: true }));
api.use('/improvement-plans', crudRouter({ model: ImprovementPlan, hasStudent: true, fields: ['target', 'actions', 'review_date', 'status'], filters: ['status'], sort: { review_date: 1 } }));
api.use('/behaviour', crudRouter({ model: Behaviour, hasStudent: true, fields: ['date', 'type', 'observation', 'action_taken'], filters: ['type'], searchCols: ['observation'], sort: sNameDesc }));
api.use('/achievements', crudRouter({ model: Achievement, hasStudent: true, fields: ['date', 'title', 'category', 'level', 'description'], filters: ['category'], searchCols: ['title'], sort: sNameDesc }));
api.use('/parent-meetings', crudRouter({ model: ParentMeeting, hasStudent: true, fields: ['date', 'attendees', 'discussion', 'follow_up', 'follow_up_date'], searchCols: ['discussion'], sort: sNameDesc }));
api.use('/student-notes', crudRouter({ model: StudentNote, hasStudent: true, fields: ['note'], sort: { created_at: -1 } }));
api.use('/diary', crudRouter({ model: Diary, fields: ['date', 'title', 'content'], searchCols: ['title', 'content'], sort: sNameDesc }));
api.use('/events', crudRouter({ model: Event, yearScoped: false, fields: ['title', 'type', 'start_date', 'end_date', 'description', 'academic_year_id'], filters: ['type'], sort: { start_date: 1 } }));
api.use('/timetable', crudRouter({ model: Timetable, fields: ['day', 'period', 'subject', 'start_time', 'end_time'], sort: { day: 1, period: 1 } }));

app.use('/api', api);
app.use('/api', notFound);

// In production, serve the built React app from frontend/dist
const dist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);

export default app;

// On Vercel the app runs as a serverless function (see api/index.mjs),
// so only start a normal server when running locally / on a VPS.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then((conn) => {
      console.log(`✔ Connected to MongoDB database "${conn.name}"`);
      app.listen(PORT, () => console.log(`✔ EduJourney API running on http://localhost:${PORT}`));
    })
    .catch((err) => {
      console.error('✖ Could not connect to MongoDB:', err.message);
      console.error('  Check MONGO_URI in backend/.env and that your IP is allowed in MongoDB Atlas → Network Access.');
      process.exit(1);
    });
}
