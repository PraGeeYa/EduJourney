// All MongoDB collections used by EduJourney (Mongoose models).
// Field names use snake_case so the React app can use them directly.
// Calendar dates are stored as 'YYYY-MM-DD' strings to avoid timezone shifts.
import mongoose from 'mongoose';

const { Schema } = mongoose;
const Ref = (model, required = true) => ({ type: Schema.Types.ObjectId, ref: model, required, index: true });
const DateStr = { type: String, match: /^\d{4}-\d{2}-\d{2}$/ };

// Every document is returned to the frontend with `id` (string) instead of `_id`
function base(definition, options = {}) {
  const schema = new Schema(definition, {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
    ...options,
  });
  const transform = (doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    for (const [k, v] of Object.entries(ret)) if (v instanceof mongoose.Types.ObjectId) ret[k] = String(v);
    return ret;
  };
  schema.set('toJSON', { transform });
  schema.set('toObject', { transform });
  return schema;
}

// ---------- Teacher & settings ----------
export const Teacher = mongoose.model(
  'Teacher',
  base({
    full_name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true },
  })
);

export const Setting = mongoose.model('Setting', base({ key: { type: String, required: true, unique: true }, value: Schema.Types.Mixed }));

// ---------- Academic years & students ----------
export const AcademicYear = mongoose.model(
  'AcademicYear',
  base({
    year: { type: Number, required: true, unique: true },
    grade: { type: Number, required: true, min: 1, max: 13 },
    class_name: { type: String, default: 'A' },
    is_current: { type: Boolean, default: false },
  })
);

export const Student = mongoose.model(
  'Student',
  base({
    admission_no: { type: String, required: true, unique: true, trim: true },
    full_name: { type: String, required: true, trim: true },
    name_with_initials: String,
    date_of_birth: DateStr,
    gender: { type: String, enum: ['Male', 'Female', null] },
    address: String,
    religion: String,
    nationality: { type: String, default: 'Sri Lankan' },
    birth_cert_no: String,
    blood_group: String,
    medical_notes: String,
    special_needs: String,
    previous_school: String,
    admission_date: DateStr,
    photo_path: String,
    guardian_name: String,
    guardian_relation: String,
    guardian_phone: String,
    guardian_phone2: String,
    guardian_email: String,
    guardian_occupation: String,
    father_name: String,
    mother_name: String,
    emergency_contact: String,
    status: { type: String, enum: ['active', 'archived', 'left'], default: 'active', index: true },
    archived_reason: String,
  })
);

// Which students were in the class in which year (Grade 3 → 4 → 5)
const enrollment = base({ student_id: Ref('Student'), academic_year_id: Ref('AcademicYear'), index_no: Number });
enrollment.index({ student_id: 1, academic_year_id: 1 }, { unique: true });
export const Enrollment = mongoose.model('Enrollment', enrollment);

// ---------- Exams & marks ----------
export const Exam = mongoose.model(
  'Exam',
  base({
    academic_year_id: Ref('AcademicYear'),
    name: { type: String, required: true },
    term: { type: Number, required: true, min: 1, max: 3 },
    exam_date: DateStr,
    max_marks: { type: Number, default: 100 },
  })
);

const mark = base({
  exam_id: Ref('Exam'),
  student_id: Ref('Student'),
  subject: { type: String, required: true },
  score: { type: Number, default: null },
  absent: { type: Boolean, default: false },
});
mark.index({ exam_id: 1, student_id: 1, subject: 1 }, { unique: true });
export const Mark = mongoose.model('Mark', mark);

// ---------- Attendance ----------
const attendance = base({
  student_id: Ref('Student'),
  academic_year_id: Ref('AcademicYear'),
  date: { ...DateStr, required: true },
  status: { type: String, enum: ['present', 'absent', 'late', 'excused'], required: true },
  note: String,
});
attendance.index({ student_id: 1, date: 1 }, { unique: true });
attendance.index({ academic_year_id: 1, date: 1 });
export const Attendance = mongoose.model('Attendance', attendance);

// ---------- Homework ----------
export const Homework = mongoose.model(
  'Homework',
  base({
    academic_year_id: Ref('AcademicYear'),
    subject: { type: String, required: true },
    title: { type: String, required: true },
    description: String,
    assigned_date: DateStr,
    due_date: DateStr,
  })
);
const hwStatus = base({
  homework_id: Ref('Homework'),
  student_id: Ref('Student'),
  status: { type: String, enum: ['pending', 'completed', 'late', 'not_submitted'], default: 'pending' },
});
hwStatus.index({ homework_id: 1, student_id: 1 }, { unique: true });
export const HomeworkStatus = mongoose.model('HomeworkStatus', hwStatus);

// ---------- Scholarship ----------
export const ScholarshipPaper = mongoose.model(
  'ScholarshipPaper',
  base({ academic_year_id: Ref('AcademicYear'), title: { type: String, required: true }, paper_date: DateStr })
);
const schScore = base({
  paper_id: Ref('ScholarshipPaper'),
  student_id: Ref('Student'),
  paper1: { type: Number, min: 0, max: 100, default: null },
  paper2: { type: Number, min: 0, max: 100, default: null },
});
schScore.index({ paper_id: 1, student_id: 1 }, { unique: true });
export const ScholarshipScore = mongoose.model('ScholarshipScore', schScore);

// ---------- Student development ----------
export const Skill = mongoose.model(
  'Skill',
  base({
    student_id: Ref('Student'),
    academic_year_id: Ref('AcademicYear'),
    term: { type: Number, min: 1, max: 3 },
    skill: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: String,
  })
);

export const Strength = mongoose.model(
  'Strength',
  base({
    student_id: Ref('Student'),
    academic_year_id: Ref('AcademicYear'),
    type: { type: String, enum: ['strength', 'weakness'], required: true },
    area: { type: String, required: true },
    description: String,
  })
);

export const ImprovementPlan = mongoose.model(
  'ImprovementPlan',
  base({
    student_id: Ref('Student'),
    academic_year_id: Ref('AcademicYear'),
    target: { type: String, required: true },
    actions: String,
    review_date: DateStr,
    status: { type: String, enum: ['in_progress', 'achieved', 'not_achieved'], default: 'in_progress' },
  })
);

export const Behaviour = mongoose.model(
  'Behaviour',
  base({
    student_id: Ref('Student'),
    academic_year_id: Ref('AcademicYear'),
    date: { ...DateStr, required: true },
    type: { type: String, enum: ['positive', 'concern', 'neutral'], required: true },
    observation: { type: String, required: true },
    action_taken: String,
  })
);

export const Achievement = mongoose.model(
  'Achievement',
  base({
    student_id: Ref('Student'),
    academic_year_id: Ref('AcademicYear'),
    date: { ...DateStr, required: true },
    title: { type: String, required: true },
    category: String,
    level: String,
    description: String,
  })
);

export const Portfolio = mongoose.model(
  'Portfolio',
  base({
    student_id: Ref('Student'),
    academic_year_id: Ref('AcademicYear', false),
    title: { type: String, required: true },
    category: String,
    file_path: { type: String, required: true },
  })
);

export const ParentMeeting = mongoose.model(
  'ParentMeeting',
  base({
    student_id: Ref('Student'),
    academic_year_id: Ref('AcademicYear'),
    date: { ...DateStr, required: true },
    attendees: String,
    discussion: { type: String, required: true },
    follow_up: String,
    follow_up_date: DateStr,
  })
);

export const StudentNote = mongoose.model(
  'StudentNote',
  base({ student_id: Ref('Student'), academic_year_id: Ref('AcademicYear', false), note: { type: String, required: true } })
);

// ---------- Classroom ----------
export const Diary = mongoose.model(
  'Diary',
  base({ academic_year_id: Ref('AcademicYear', false), date: { ...DateStr, required: true }, title: String, content: { type: String, required: true } })
);

export const Event = mongoose.model(
  'Event',
  base({
    academic_year_id: Ref('AcademicYear', false),
    title: { type: String, required: true },
    type: { type: String, enum: ['event', 'exam', 'meeting', 'holiday', 'other'], default: 'event' },
    start_date: { ...DateStr, required: true },
    end_date: DateStr,
    description: String,
  })
);

const timetable = base({
  academic_year_id: Ref('AcademicYear'),
  day: { type: Number, required: true, min: 1, max: 5 },
  period: { type: Number, required: true, min: 1, max: 10 },
  subject: { type: String, required: true },
  start_time: String,
  end_time: String,
});
timetable.index({ academic_year_id: 1, day: 1, period: 1 }, { unique: true });
export const Timetable = mongoose.model('Timetable', timetable);

// ---------- Lesson plans (බහුතල පාඩම් සටහන) ----------
const Activities = { type: [String], default: [] };
export const LessonPlan = mongoose.model(
  'LessonPlan',
  base({
    academic_year_id: Ref('AcademicYear'),
    date: { ...DateStr, required: true },               // 1. දිනය
    subject: { type: String, required: true, trim: true }, // 2. විෂයය
    duration: { type: Number, default: 60, min: 1, max: 600 }, // 3. කාලය (minutes)
    unit: String,                                       // 4. විෂය ක්ෂේත්‍රය / ඒකකය
    competency: String,                                 // 5. නිපුණතාවය
    learning_outcome: String,                           // 6. ඉගෙනුම් පලය
    resources: String,                                  // 7. ඉගෙනුම් සම්පත්
    methods: String,                                    // 8. ඉගෙනුම් ක්‍රමවේද
    intro_activities: Activities,                       // 9. හඳුන්වා දීමේ ක්‍රියාකාරකම
    practice_activities: Activities,                    //    භාවිත ක්‍රියාකාරකම
    assessment_activity: String,                        //    තක්සේරු ක්‍රියාකාරකම
    remedial_activities: Activities,                    //    ප්‍රතිකාර්ය ක්‍රියාකාරකම
    feed_forward: String,                               //    ඉදිරි පෝෂණය
    consolidation_activity: String,                     //    තහවුරු කිරීමේ ක්‍රියාකාරකම
    annex: String,                                      //    ඇමුණුම
    annex_image: String,
    principal_remarks: String,
    status: { type: String, enum: ['draft', 'completed'], default: 'completed' },
  })
);

// Collections included in backup/restore (parents before children)
export const BACKUP_MODELS = {
  settings: Setting,
  academic_years: AcademicYear,
  students: Student,
  enrollments: Enrollment,
  exams: Exam,
  marks: Mark,
  attendance: Attendance,
  homework: Homework,
  homework_status: HomeworkStatus,
  scholarship_papers: ScholarshipPaper,
  scholarship_scores: ScholarshipScore,
  skills: Skill,
  strengths: Strength,
  improvement_plans: ImprovementPlan,
  behaviour: Behaviour,
  achievements: Achievement,
  portfolio: Portfolio,
  parent_meetings: ParentMeeting,
  student_notes: StudentNote,
  diary: Diary,
  events: Event,
  timetable: Timetable,
  lesson_plans: LessonPlan,
};

// When a student is deleted permanently, remove everything that belongs to them
export async function deleteStudentCascade(studentId) {
  const models = [Enrollment, Mark, Attendance, HomeworkStatus, ScholarshipScore, Skill, Strength, ImprovementPlan, Behaviour, Achievement, Portfolio, ParentMeeting, StudentNote];
  await Promise.all(models.map((m) => m.deleteMany({ student_id: studentId })));
  await Student.deleteOne({ _id: studentId });
}
