import { Link } from 'react-router-dom';
import { Smile, Trophy } from 'lucide-react';
import { tr } from '../context/LangContext';
import { Badge } from '../components/ui';
import { fmtDate, fmtDateTime } from '../utils/useFetch';

const studentCol = { key: 'student_name', label: 'Student', studentCol: true, render: (r) => <Link className="font-medium hover:text-brand-600" to={`/students/${r.student_id}`}>{r.student_name}</Link> };
const dateCol = (key = 'date', label = 'Date') => ({ key, label, render: (r) => <span className="whitespace-nowrap">{fmtDate(r[key])}</span> });
const textCol = (key, label) => ({ key, label, render: (r) => <span className="line-clamp-2 max-w-md">{r[key] || '-'}</span> });

const behaviourTone = { positive: 'green', concern: 'red', neutral: 'slate' };
export const BEHAVIOUR_CFG = {
  title: 'Behaviour',
  subtitle: 'Classroom observations – positive moments and concerns',
  icon: Smile,
  endpoint: '/behaviour',
  columns: [dateCol(), studentCol, { key: 'type', label: 'Type', render: (r) => <Badge tone={behaviourTone[r.type]}>{tr(r.type)}</Badge> }, textCol('observation', 'Observation'), textCol('action_taken', 'Action taken')],
  fields: [
    { name: 'student_id', label: 'Student', type: 'student', required: true },
    { name: 'date', label: 'Date', type: 'date', required: true, defaultToday: true },
    { name: 'type', label: 'Type', type: 'select', required: true, options: [{ value: 'positive', label: 'Positive' }, { value: 'concern', label: 'Concern' }, { value: 'neutral', label: 'Neutral' }] },
    { name: 'observation', label: 'Observation', type: 'textarea', required: true },
    { name: 'action_taken', label: 'Action taken', type: 'textarea' },
  ],
  defaults: { type: 'positive' },
  filters: [{ name: 'type', label: 'Type', options: ['positive', 'concern', 'neutral'] }],
};

export const ACHIEVEMENT_CFG = {
  title: 'Achievements',
  subtitle: 'Certificates, awards, competitions and activities',
  icon: Trophy,
  endpoint: '/achievements',
  columns: [dateCol(), studentCol, { key: 'title', label: 'Achievement', render: (r) => <span className="font-medium">🏆 {r.title}</span> }, { key: 'category', label: 'Category', render: (r) => tr(r.category) || '-' }, { key: 'level', label: 'Level', render: (r) => (r.level ? <Badge tone="violet">{tr(r.level)}</Badge> : '-') }],
  fields: [
    { name: 'student_id', label: 'Student', type: 'student', required: true },
    { name: 'title', label: 'Title', required: true, full: true },
    { name: 'date', label: 'Date', type: 'date', required: true, defaultToday: true },
    { name: 'category', label: 'Category', type: 'select', options: ['Academic', 'Sports', 'Arts', 'Music', 'Dancing', 'Speech & Drama', 'Leadership', 'Community', 'Other'] },
    { name: 'level', label: 'Level', type: 'select', options: ['Class', 'School', 'Zonal', 'Divisional', 'Provincial', 'National', 'International'] },
    { name: 'description', label: 'Description', type: 'textarea' },
  ],
  filters: [{ name: 'category', label: 'Category', options: ['Academic', 'Sports', 'Arts', 'Music', 'Dancing', 'Speech & Drama', 'Leadership', 'Community', 'Other'] }],
};

export const MEETING_CFG = {
  title: 'Parent meetings',
  icon: Smile,
  endpoint: '/parent-meetings',
  columns: [dateCol(), studentCol, { key: 'attendees', label: 'Attended' }, textCol('discussion', 'Discussion'), textCol('follow_up', 'Follow-up'), dateCol('follow_up_date', 'Follow-up date')],
  fields: [
    { name: 'student_id', label: 'Student', type: 'student', required: true },
    { name: 'date', label: 'Meeting date', type: 'date', required: true, defaultToday: true },
    { name: 'attendees', label: 'Attended by (e.g. Mother)' },
    { name: 'discussion', label: 'Discussion', type: 'textarea', required: true },
    { name: 'follow_up', label: 'Follow-up actions', type: 'textarea' },
    { name: 'follow_up_date', label: 'Follow-up date', type: 'date' },
  ],
};

export const NOTE_CFG = {
  title: 'Private note',
  endpoint: '/student-notes',
  columns: [{ key: 'created_at', label: 'Written', render: (r) => <span className="whitespace-nowrap">{fmtDateTime(r.created_at)}</span> }, { key: 'note', label: 'Note', render: (r) => <span className="whitespace-pre-wrap">{r.note}</span> }],
  fields: [{ name: 'note', label: 'Note', type: 'textarea', required: true }],
  searchable: false,
};

export const STRENGTH_CFG = {
  title: 'Strengths & Weaknesses',
  icon: Smile,
  endpoint: '/strengths',
  columns: [studentCol, { key: 'type', label: 'Type', render: (r) => <Badge tone={r.type === 'strength' ? 'green' : 'amber'}>{tr(r.type === 'strength' ? 'Strength' : 'Needs improvement')}</Badge> }, { key: 'area', label: 'Area', render: (r) => <span className="font-medium">{r.area}</span> }, textCol('description', 'Details')],
  fields: [
    { name: 'student_id', label: 'Student', type: 'student', required: true },
    { name: 'type', label: 'Type', type: 'select', required: true, options: [{ value: 'strength', label: 'Strength' }, { value: 'weakness', label: 'Needs improvement' }] },
    { name: 'area', label: 'Area (e.g. Reading fluency)', required: true },
    { name: 'description', label: 'Details', type: 'textarea' },
  ],
  defaults: { type: 'strength' },
  filters: [{ name: 'type', label: 'Type', options: [{ value: 'strength', label: 'Strengths' }, { value: 'weakness', label: 'Needs improvement' }] }],
};

const planTone = { in_progress: 'sky', achieved: 'green', not_achieved: 'red' };
export const PLAN_CFG = {
  title: 'Improvement plan',
  icon: Smile,
  endpoint: '/improvement-plans',
  columns: [studentCol, { key: 'target', label: 'Learning target', render: (r) => <span className="font-medium">{r.target}</span> }, textCol('actions', 'Actions / support'), dateCol('review_date', 'Review'), { key: 'status', label: 'Status', render: (r) => <Badge tone={planTone[r.status]}>{tr(r.status)}</Badge> }],
  fields: [
    { name: 'student_id', label: 'Student', type: 'student', required: true },
    { name: 'target', label: 'Learning target', required: true, full: true },
    { name: 'actions', label: 'Actions / support activities', type: 'textarea' },
    { name: 'review_date', label: 'Review date', type: 'date' },
    { name: 'status', label: 'Status', type: 'select', options: [{ value: 'in_progress', label: 'In progress' }, { value: 'achieved', label: 'Achieved' }, { value: 'not_achieved', label: 'Not achieved' }] },
  ],
  defaults: { status: 'in_progress' },
  filters: [{ name: 'status', label: 'Status', options: [{ value: 'in_progress', label: 'In progress' }, { value: 'achieved', label: 'Achieved' }, { value: 'not_achieved', label: 'Not achieved' }] }],
};
