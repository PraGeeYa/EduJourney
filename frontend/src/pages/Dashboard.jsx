import { Link } from 'react-router-dom';
import { Users, UserCheck, UserX, Percent, UserPlus, ClipboardList, CalendarCheck, FileText, Cake, CalendarDays, Bell, BookOpen, Target, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from 'recharts';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import useFetch, { fmtDate } from '../utils/useFetch';
import { tr } from '../context/LangContext';
import { Avatar, Badge, Card, Empty, Spinner, StatCard } from '../components/ui';

const reminderIcon = { birthday: Cake, event: CalendarDays, exam: ClipboardList, meeting: Users, review: Target, marks: AlertTriangle, homework: BookOpen };
const reminderTone = { birthday: 'bg-pink-50 text-pink-600', exam: 'bg-violet-50 text-violet-600', marks: 'bg-amber-50 text-amber-600', default: 'bg-brand-50 text-brand-600' };

function StudentMini({ list, tone, field, suffix = '' }) {
  if (!list?.length) return <p className="py-3 text-sm text-slate-400">{tr('None right now')} 🎉</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {list.slice(0, 6).map((s) => (
        <li key={s.id}>
          <Link to={`/students/${s.id}`} className="flex items-center gap-3 py-2 hover:text-brand-700">
            <Avatar student={s} size={30} />
            <span className="flex-1 truncate text-sm font-medium">{s.full_name}</span>
            <Badge tone={tone}>
              {field === 'change' && s.change > 0 ? '+' : ''}
              {s[field]}
              {suffix}
            </Badge>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Reminder sentences from the server are rebuilt so they can be shown in Sinhala
function reminderText(r) {
  let m;
  if (r.type === 'birthday' && (m = r.text.match(/^(.*)'s birthday$/))) return tr("{name}'s birthday", { name: m[1] });
  if (r.type === 'marks' && (m = r.text.match(/^(.*): marks missing for (\d+) student\(s\)$/))) return tr('{exam}: marks missing for {n} student(s)', { exam: m[1], n: m[2] });
  if (r.type === 'meeting' && (m = r.text.match(/^Follow up with (.*)'s parent$/))) return tr("Follow up with {name}'s parent", { name: m[1] });
  if (r.type === 'review' && (m = r.text.match(/^Review plan: (.*)$/))) return `${tr('Review plan')}: ${m[1]}`;
  if (r.type === 'homework' && (m = r.text.match(/^Check homework: (.*)$/))) return `${tr('Check homework')}: ${m[1]}`;
  return r.text;
}

export default function Dashboard() {
  const { yearId, t } = useApp();
  const { teacher } = useAuth();
  const { data: d, loading } = useFetch('/dashboard', { yearId }, { skip: !yearId });
  const { data: daily } = useFetch('/attendance/daily', { yearId }, { skip: !yearId });

  if (loading || !d) return <Spinner />;

  const actions = [
    { to: '/students/new', label: t('addStudent'), icon: UserPlus, tone: 'from-brand-500 to-brand-600' },
    { to: '/exams', label: t('enterMarks'), icon: ClipboardList, tone: 'from-violet-500 to-violet-600' },
    { to: '/attendance', label: t('attendance'), icon: CalendarCheck, tone: 'from-emerald-500 to-emerald-600' },
    { to: '/reports', label: t('generateReport'), icon: FileText, tone: 'from-amber-500 to-orange-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-600 to-violet-600 p-6 text-white sm:p-8">
        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              {t('welcome')}, {teacher?.full_name || 'Teacher'}! 👋
            </h1>
            <p className="mt-1 text-brand-100">{t('glance')}</p>
          </div>
          <div className="rounded-2xl bg-white/15 px-5 py-3 backdrop-blur">
            <div className="text-xs uppercase tracking-wider text-brand-100">{t('currentYear')}</div>
            <div className="text-xl font-bold">
              {t('Grade {g} – {y}', { g: d.year.grade, y: d.year.year })}
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-violet-400/20" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={t('students')} value={d.totalStudents} icon={Users} hint={t('{m} boys · {f} girls', { m: d.gender.male, f: d.gender.female })} />
        <StatCard label={t('Present today')} value={d.attendanceMarked ? d.present : '–'} icon={UserCheck} tone="green" hint={d.attendanceMarked ? null : t('Not marked yet')} />
        <StatCard label={t('Absent today')} value={d.attendanceMarked ? d.absent : '–'} icon={UserX} tone="red" />
        <StatCard label={t('Class average')} value={d.classAverage != null ? `${Math.round(d.classAverage)}%` : '–'} icon={Percent} tone="violet" hint={d.yearAttendance != null ? t('Attendance {p}%', { p: d.yearAttendance }) : null} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={t('classPerformance')} className="lg:col-span-2">
          {d.subjectAverages.length === 0 ? (
            <Empty text={t('Enter exam marks to see class performance')} />
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <div className="mb-2 text-xs font-semibold uppercase text-slate-400">{t('Subject averages – latest exam')}</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={d.subjectAverages.map((x) => ({ ...x, subject: t(x.subject) }))} margin={{ left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
                    <XAxis dataKey="subject" tick={{ fontSize: 10 }} interval={0} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="average" name={t('average')} fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div>
                <div className="mb-2 text-xs font-semibold uppercase text-slate-400">{t('Average by exam')}</div>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={d.examTrend} margin={{ left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} tickFormatter={(v) => v.split(' ').slice(0, 2).join(' ')} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line dataKey="average" name={t('average')} stroke="#8b5cf6" strokeWidth={3} dot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </Card>

        <Card title={t('quickActions')}>
          <div className="grid grid-cols-2 gap-3">
            {actions.map((a) => (
              <Link key={a.to} to={a.to} className={`flex flex-col gap-3 rounded-2xl bg-gradient-to-br ${a.tone} p-4 text-white transition hover:-translate-y-0.5 hover:shadow-lg`}>
                <a.icon size={22} />
                <span className="text-sm font-semibold leading-tight">{a.label}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={<span className="flex items-center gap-2"><Bell size={16} /> {t('reminders')}</span>} className="lg:col-span-1">
          {d.reminders.length === 0 ? (
            <Empty text={t('No reminders')} />
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {d.reminders.map((r, i) => {
                const Icon = reminderIcon[r.type] || Bell;
                const link = r.student_id ? `/students/${r.student_id}` : r.exam_id ? `/exams/${r.exam_id}` : '/';
                return (
                  <li key={i}>
                    <Link to={link} className="flex items-start gap-3 rounded-xl p-2 hover:bg-slate-50">
                      <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${reminderTone[r.type] || reminderTone.default}`}>
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium">{reminderText(r)}</div>
                        {r.date && <div className="text-xs text-slate-500">{r.type === 'birthday' && r.days === 0 ? `${t('Today!')} 🎂` : fmtDate(r.date)}</div>}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title={t('Attendance – last 30 days')} className="lg:col-span-2">
          {!daily?.length ? (
            <Empty text={t('No attendance recorded yet')} />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={daily} margin={{ left: -20 }}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Area dataKey="present" stroke="#10b981" fill="url(#g1)" strokeWidth={2} name={t('present')} />
                <Area dataKey="absent" stroke="#f43f5e" fill="transparent" strokeWidth={2} name={t('absent')} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Automatic performance analysis */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card title={<span className="flex items-center gap-2 text-rose-600"><AlertTriangle size={16} /> {t('needSupport')}</span>}>
          <StudentMini list={d.needSupport} tone="red" field="average" suffix="%" />
        </Card>
        <Card title={<span className="flex items-center gap-2 text-emerald-600"><TrendingUp size={16} /> {t('improving')}</span>}>
          <StudentMini list={d.improving} tone="green" field="change" />
        </Card>
        <Card title={<span className="flex items-center gap-2 text-amber-600"><TrendingDown size={16} /> {t('declining')}</span>}>
          <StudentMini list={d.declining} tone="amber" field="change" />
        </Card>
      </div>
    </div>
  );
}
