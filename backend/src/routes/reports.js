import { Router } from 'express';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { AcademicYear, Attendance, Enrollment, Exam, Skill, Strength, Student } from '../models/index.js';
import { ah, HttpError } from '../middleware/error.js';
import { resolveYearId, getRoster, getSettings, gradeFor, clean, oid, round1, avg } from '../utils/helpers.js';
import { buildResultSheet } from './exams.js';
import { STUDENT_FIELDS } from './students.js';

const router = Router();
const INDIGO = '#4338ca';

function pdfHeader(doc, settings, title, subtitle) {
  doc.rect(0, 0, doc.page.width, 90).fill(INDIGO);
  doc.fillColor('#fff').fontSize(20).font('Helvetica-Bold').text(settings.school_name || 'EduJourney', 50, 24);
  doc.fontSize(11).font('Helvetica').text(settings.school_address || 'Smart Classroom & Student Development System', 50, 50);
  doc.fillColor('#111').fontSize(16).font('Helvetica-Bold').text(title, 50, 110);
  if (subtitle) doc.fontSize(10).font('Helvetica').fillColor('#555').text(subtitle, 50, 132);
  doc.fillColor('#111');
  doc.y = 160;
}

function table(doc, headers, rows, widths, opts = {}) {
  const x0 = 50;
  let y = doc.y;
  const rowH = opts.rowH || 20;
  const drawRow = (cells, bold, fill) => {
    if (y + rowH > doc.page.height - 60) {
      doc.addPage();
      y = 50;
    }
    if (fill) doc.rect(x0, y, widths.reduce((a, b) => a + b, 0), rowH).fill(fill);
    doc.fillColor('#111').font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(opts.fontSize || 10);
    let x = x0;
    cells.forEach((c, i) => {
      doc.text(String(c ?? ''), x + 4, y + 6, { width: widths[i] - 8, height: rowH, ellipsis: true, lineBreak: false });
      x += widths[i];
    });
    doc.moveTo(x0, y + rowH).lineTo(x, y + rowH).strokeColor('#ddd').stroke();
    y += rowH;
  };
  drawRow(headers, true, '#e0e7ff');
  rows.forEach((r, i) => drawRow(r, false, i % 2 ? '#f8fafc' : null));
  doc.x = x0;
  doc.y = y + 14;
}

// ---------- Student report card (PDF) ----------
async function renderReport(doc, s, yearId, term, comment, settings, sheetCache = {}) {
    const yid = oid(yearId);
    const sid = oid(s.id);
    const year = await AcademicYear.findById(yid).lean();
    if (!year) throw new HttpError(404, 'Academic year not found');
    const enr = await Enrollment.findOne({ student_id: sid, academic_year_id: yid }).lean();
    const exams = clean(await Exam.find({ academic_year_id: yid, ...(term ? { term } : {}) }).lean()).sort(
      (a, b) => a.term - b.term || (a.exam_date || '9').localeCompare(b.exam_date || '9')
    );
    const buildResultSheetCached = async (id) => (sheetCache[id] ??= await buildResultSheet(id));

    pdfHeader(doc, settings, 'Student Progress Report', `Grade ${year.grade}${year.class_name ? ' ' + year.class_name : ''} · Academic Year ${year.year}${term ? ' · Term ' + term : ''}`);

    doc.fontSize(11).font('Helvetica-Bold').text('Student details');
    doc.moveDown(0.4).font('Helvetica').fontSize(10);
    doc.text(`Name: ${s.full_name}`);
    doc.text(`Admission No: ${s.admission_no}      Index No: ${enr?.index_no ?? '-'}      Date of birth: ${s.date_of_birth || '-'}`);
    doc.moveDown();

    // Marks per exam
    for (const ex of exams) {
      const sheet = await buildResultSheetCached(ex.id);
      const me = sheet.students.find((x) => x.id === s.id);
      if (!me || me.total === null) continue;
      doc.font('Helvetica-Bold').fontSize(11).text(`${ex.name} (Term ${ex.term})`);
      doc.moveDown(0.3);
      const rows = sheet.subjects
        .filter((sub) => me.marks[sub] !== undefined)
        .map((sub) => {
          const v = me.marks[sub];
          const st = sheet.subjectStats.find((x) => x.subject === sub);
          return [sub, v, typeof v === 'number' ? gradeFor(v) : '-', st?.average ?? '-'];
        });
      table(doc, ['Subject', 'Marks', 'Grade', 'Class average'], rows, [200, 90, 90, 115]);
      doc.font('Helvetica').fontSize(10).text(`Total: ${me.total}    Average: ${me.average}    Position: ${me.rank ?? '-'} of ${sheet.students.filter((x) => x.total !== null).length}`);
      doc.moveDown();
    }
    if (!exams.length) doc.font('Helvetica').fontSize(10).text('No examination marks recorded for this period.').moveDown();

    // Attendance
    const attRows = await Attendance.find({ student_id: sid, academic_year_id: yid }).select('status').lean();
    const att = { total: attRows.length, present: attRows.filter((a) => a.status === 'present' || a.status === 'late').length };
    doc.font('Helvetica-Bold').fontSize(11).text('Attendance');
    doc.font('Helvetica').fontSize(10).text(att.total ? `${att.present} of ${att.total} days (${Math.round((att.present / att.total) * 100)}%)` : 'Not recorded');
    doc.moveDown();

    // Skills
    const skRows = await Skill.find({ student_id: sid, academic_year_id: yid, ...(term ? { term } : {}) }).lean();
    const skMap = {};
    for (const k of skRows) (skMap[k.skill] ??= []).push(k.rating);
    const skills = Object.keys(skMap)
      .sort()
      .map((skill) => ({ skill, rating: round1(avg(skMap[skill])) }));
    if (skills.length) {
      doc.font('Helvetica-Bold').fontSize(11).text('Skills assessment (1 = beginning, 5 = excellent)');
      doc.moveDown(0.3);
      const label = (r) => ['', 'Beginning', 'Developing', 'Satisfactory', 'Good', 'Excellent'][Math.round(r)] || '';
      table(doc, ['Skill', 'Rating', 'Level'], skills.map((k) => [k.skill, k.rating, label(k.rating)]), [200, 90, 205]);
    }

    // Strengths and areas to improve
    const sw = await Strength.find({ student_id: sid, academic_year_id: yid }).lean();
    if (sw.length) {
      doc.font('Helvetica-Bold').fontSize(11).text('Strengths');
      doc.font('Helvetica').fontSize(10).text(sw.filter((x) => x.type === 'strength').map((x) => '• ' + x.area).join('\n') || '-');
      doc.moveDown(0.5);
      doc.font('Helvetica-Bold').fontSize(11).text('Areas for improvement');
      doc.font('Helvetica').fontSize(10).text(sw.filter((x) => x.type === 'weakness').map((x) => '• ' + x.area).join('\n') || '-');
      doc.moveDown();
    }

    // Teacher comment
    doc.font('Helvetica-Bold').fontSize(11).text("Class teacher's comment");
    doc.font('Helvetica').fontSize(10).text(comment || '_______________________________________________________________________________');
    doc.moveDown(3);
    if (doc.y > doc.page.height - 110) doc.addPage();
    const yy = doc.y;
    const o = { width: 220, lineBreak: false };
    doc.text('.............................................', 50, yy, o);
    doc.text('.............................................', 330, yy, o);
    doc.text(settings.teacher_name || 'Class Teacher', 50, yy + 14, o);
    doc.text("Parent / Guardian's signature", 330, yy + 14, o);
}

router.get(
  '/student/:id/pdf',
  ah(async (req, res) => {
    const yearId = await resolveYearId(req);
    const term = req.query.term ? parseInt(req.query.term, 10) : null;
    const settings = await getSettings();
    const s = clean(await Student.findById(oid(req.params.id)).lean());
    if (!s) throw new HttpError(404, 'Student not found');
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="report-${s.admission_no}${term ? '-T' + term : ''}.pdf"`);
    doc.pipe(res);
    await renderReport(doc, s, yearId, term, req.query.comment, settings);
    doc.end();
  })
);

// All report cards for the class in one PDF (one student per page)
router.get(
  '/class-reports.pdf',
  ah(async (req, res) => {
    const yearId = await resolveYearId(req);
    const term = req.query.term ? parseInt(req.query.term, 10) : null;
    const settings = await getSettings();
    const roster = await getRoster(yearId);
    if (!roster.length) throw new HttpError(400, 'No students in this year');
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="class-report-cards${term ? '-T' + term : ''}.pdf"`);
    doc.pipe(res);
    const cache = {};
    for (let i = 0; i < roster.length; i++) {
      if (i > 0) doc.addPage();
      const s = clean(await Student.findById(roster[i].id).lean());
      await renderReport(doc, s, yearId, term, null, settings, cache);
    }
    doc.end();
  })
);

// ---------- Class result sheet (PDF) ----------
router.get(
  '/exam/:examId/pdf',
  ah(async (req, res) => {
    const settings = await getSettings();
    const sheet = await buildResultSheet(req.params.examId);
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="class-results-${sheet.exam.id}.pdf"`);
    doc.pipe(res);
    pdfHeader(doc, settings, `${sheet.exam.name} – Class Result Sheet`, `Grade ${sheet.exam.grade} · ${sheet.exam.year} · Term ${sheet.exam.term} · Class average: ${sheet.classAverage ?? '-'}`);
    const subW = Math.max(50, Math.floor(430 / sheet.subjects.length));
    table(
      doc,
      ['No', 'Name', ...sheet.subjects.map((x) => x.slice(0, 8)), 'Total', 'Avg', 'Rank'],
      sheet.students.map((s) => [s.index_no, s.full_name, ...sheet.subjects.map((sub) => s.marks[sub] ?? ''), s.total ?? '', s.average ?? '', s.rank ?? '']),
      [30, 170, ...sheet.subjects.map(() => subW), 50, 45, 40],
      { fontSize: 9, rowH: 18 }
    );
    doc.end();
  })
);

// ---------- Excel: student list ----------
router.get(
  '/students.xlsx',
  ah(async (req, res) => {
    const yearId = await resolveYearId(req);
    const roster = await getRoster(yearId);
    const ids = roster.map((r) => r.id);
    const full = clean(await Student.find({ _id: { $in: ids } }).lean());
    const byId = Object.fromEntries(full.map((s) => [s.id, s]));
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Students');
    ws.columns = [{ header: 'index_no', key: 'index_no', width: 9 }, ...STUDENT_FIELDS.map((f) => ({ header: f, key: f, width: 20 }))];
    ws.getRow(1).font = { bold: true };
    for (const r of roster) ws.addRow({ ...byId[r.id], index_no: r.index_no });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="students.xlsx"');
    await wb.xlsx.write(res);
    res.end();
  })
);

// ---------- Excel: attendance register for a month ----------
router.get(
  '/attendance.xlsx',
  ah(async (req, res) => {
    const yearId = await resolveYearId(req);
    const month = req.query.month || new Date().toLocaleDateString('en-CA').slice(0, 7);
    const [y, m] = month.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const roster = await getRoster(yearId);
    const end = new Date(y, m, 1).toLocaleDateString('en-CA');
    const att = await Attendance.find({ academic_year_id: oid(yearId), date: { $gte: `${month}-01`, $lt: end } }).lean();
    const map = {};
    for (const a of att) (map[String(a.student_id)] ??= {})[Number(a.date.slice(8, 10))] = a.status;
    const code = { present: 'P', absent: 'A', late: 'L', excused: 'E' };

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(`Attendance ${month}`);
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    ws.addRow(['No', 'Name', ...days, 'Present', 'Absent']).font = { bold: true };
    for (const s of roster) {
      const row = days.map((d) => code[map[s.id]?.[d]] || '');
      ws.addRow([s.index_no, s.full_name, ...row, row.filter((x) => x === 'P' || x === 'L').length, row.filter((x) => x === 'A').length]);
    }
    ws.getColumn(2).width = 30;
    for (let i = 3; i <= daysInMonth + 2; i++) ws.getColumn(i).width = 4;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="attendance-${month}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  })
);

export default router;
