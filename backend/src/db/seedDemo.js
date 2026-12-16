// Adds FICTIONAL demo data so you can explore the system.
// Run with:  npm run db:demo     (only runs when there are no students yet)
import 'dotenv/config';
import { connectDB, disconnectDB } from './connection.js';
import { AcademicYear, Attendance, Enrollment, Event, Exam, Mark, Skill, Student, Timetable } from '../models/index.js';
import { DEFAULT_SETTINGS } from '../utils/defaults.js';

const first = ['Nethmi', 'Sahan', 'Kavindi', 'Dinuka', 'Sanduni', 'Pasindu', 'Hiruni', 'Ravindu', 'Tharushi', 'Kaveesha', 'Imesh', 'Senuri', 'Yasiru', 'Dulmini', 'Chamod', 'Ishara', 'Thisara', 'Nadeesha', 'Kasun', 'Sithumi', 'Lahiru', 'Methmi', 'Akila', 'Sewmini', 'Dilshan', 'Hansika', 'Supun', 'Vihanga', 'Oshadi', 'Nimesh', 'Piumi', 'Ranuka', 'Senali', 'Tharindu', 'Amaya'];
const last = ['Perera', 'Fernando', 'Silva', 'Jayasinghe', 'Bandara', 'Wijesinghe', 'Rathnayake', 'Gunawardena', 'Herath', 'Dissanayake'];
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
const fmt = (d) => d.toLocaleDateString('en-CA');

async function main() {
  await connectDB();
  try {
    if (await Student.exists({})) {
      console.log('Students already exist – demo data not added.');
      return;
    }
    const year = await AcademicYear.findOne({ is_current: true });
    if (!year) throw new Error('Run "npm run db:setup" first');

    const students = [];
    for (let i = 0; i < 35; i++) {
      const dob = new Date(year.year - year.grade - 5, rand(0, 11), rand(1, 28));
      const s = await Student.create({
        admission_no: String(5001 + i),
        full_name: `${first[i]} ${last[i % last.length]}`,
        name_with_initials: `${first[i][0]}. ${last[i % last.length]}`,
        date_of_birth: fmt(dob),
        gender: i % 2 === 0 ? 'Female' : 'Male',
        address: `${rand(1, 200)}, Temple Road, Colombo`,
        guardian_name: `Mr./Mrs. ${last[i % last.length]}`,
        guardian_relation: i % 3 ? 'Mother' : 'Father',
        guardian_phone: `07${rand(10000000, 89999999)}`,
        admission_date: `${year.year - 2}-01-15`,
      });
      await Enrollment.create({ student_id: s._id, academic_year_id: year._id, index_no: i + 1 });
      students.push({ id: s._id, ability: rand(45, 90) });
    }

    // Exams with marks
    const subjects = DEFAULT_SETTINGS.subjects.slice(0, 5);
    for (const [name, term, date] of [
      ['First Term Test', 1, `${year.year}-04-05`],
      ['Second Term Test', 2, `${year.year}-08-02`],
    ]) {
      const ex = await Exam.create({ academic_year_id: year._id, name, term, exam_date: date });
      const docs = [];
      for (const s of students) {
        s.ability += rand(-6, 7);
        for (const sub of subjects) docs.push({ exam_id: ex._id, student_id: s.id, subject: sub, score: clamp(s.ability + rand(-15, 12)) });
      }
      await Mark.insertMany(docs);
    }

    // Attendance for the last 20 weekdays
    const att = [];
    const d = new Date();
    let days = 0;
    while (days < 20) {
      d.setDate(d.getDate() - 1);
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      days++;
      for (const s of students) {
        const r = Math.random();
        att.push({ student_id: s.id, academic_year_id: year._id, date: fmt(d), status: r < 0.9 ? 'present' : r < 0.95 ? 'late' : 'absent' });
      }
    }
    await Attendance.insertMany(att);

    // Skills
    const skills = [];
    for (const s of students)
      for (const skill of ['Reading', 'Writing', 'Numeracy', 'Creativity', 'Teamwork'])
        skills.push({ student_id: s.id, academic_year_id: year._id, term: 1, skill, rating: rand(2, 5) });
    await Skill.insertMany(skills);

    // Events
    const soon = (k) => {
      const x = new Date();
      x.setDate(x.getDate() + k);
      return fmt(x);
    };
    await Event.insertMany([
      { academic_year_id: year._id, title: 'Sports meet', type: 'event', start_date: soon(5) },
      { academic_year_id: year._id, title: 'Third term test', type: 'exam', start_date: soon(12) },
      { academic_year_id: year._id, title: 'Parents meeting', type: 'meeting', start_date: soon(8) },
    ]);

    // Timetable
    const tt = ['Sinhala', 'Mathematics', 'English', 'Environment', 'Religion', 'Mathematics', 'Sinhala', 'Aesthetics'];
    const slots = [];
    for (let day = 1; day <= 5; day++) for (let p = 1; p <= 8; p++) slots.push({ academic_year_id: year._id, day, period: p, subject: tt[(p + day) % tt.length] });
    await Timetable.insertMany(slots);

    console.log('✔ Demo data added: 35 fictional students, 2 exams, 20 days of attendance, skills, events and timetable.');
  } catch (e) {
    console.error('Demo seed failed:', e.message);
  } finally {
    await disconnectDB();
  }
}

main();
