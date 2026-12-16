// Creates indexes, the teacher account, the first academic year and default settings.
// Run with:  npm run db:setup
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from './connection.js';
import * as models from '../models/index.js';
import { DEFAULT_SETTINGS } from '../utils/defaults.js';

const { Teacher, Setting, AcademicYear } = models;

async function main() {
  await connectDB();
  console.log(`✔ Connected to MongoDB database "${mongoose.connection.name}"`);

  // Create collections + unique indexes
  for (const m of Object.values(models)) if (m?.prototype instanceof mongoose.Model) await m.syncIndexes();
  console.log('✔ Collections and indexes ready');

  if (!(await Teacher.exists({}))) {
    const email = process.env.TEACHER_EMAIL || 'teacher@edujourney.lk';
    const password = process.env.TEACHER_PASSWORD || 'Teacher@123';
    await Teacher.create({ full_name: process.env.TEACHER_NAME || 'Class Teacher', email, password_hash: await bcrypt.hash(password, 12) });
    console.log(`✔ Teacher account created: ${email}`);
  } else {
    console.log('• Teacher account already exists');
  }

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await Setting.updateOne({ key }, { $setOnInsert: { key, value } }, { upsert: true });
  }
  console.log('✔ Default settings ready');

  if (!(await AcademicYear.exists({}))) {
    const year = parseInt(process.env.START_YEAR || new Date().getFullYear(), 10);
    const grade = parseInt(process.env.START_GRADE || 3, 10);
    await AcademicYear.create({ year, grade, is_current: true });
    console.log(`✔ Academic year ${year} (Grade ${grade}) created`);
  }

  await disconnectDB();
  console.log('\nDatabase setup complete. Start the app with:  npm run dev');
}

main().catch(async (e) => {
  console.error('Setup failed:', e.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
