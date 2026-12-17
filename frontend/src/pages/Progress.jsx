import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, AlertTriangle, TrendingDown } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import useFetch from '../utils/useFetch';
import { StudentSelect } from '../components/CrudPage';
import { Avatar, Badge, Card, Empty, PageHeader, Spinner } from '../components/ui';

const PALETTE = ['#2e4bd8', '#4fc8e8', '#e4579a'];

function List({ items, field, tone, suffix = '' }) {
  const { t } = useApp();
  if (!items?.length) return <p className="py-4 text-sm text-ink/40">{t('No students')}</p>;
  return (
    <ul className="divide-y divide-ink/[.07]">
      {items.map((s) => (
        <li key={s.id}>
          <Link to={`/students/${s.id}`} className="flex items-center gap-3 py-2 hover:text-brand-700">
            <Avatar student={s} size={28} />
            <span className="flex-1 truncate text-sm">{s.full_name}</span>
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

export default function Progress() {
  const { yearId, t } = useApp();
  const { data: p, loading } = useFetch('/analytics/progress');
  const { data: a } = useFetch('/analytics/class', { yearId }, { skip: !yearId });
  const [sid, setSid] = useState('');
  const { data: st } = useFetch(sid ? `/analytics/student/${sid}` : null, {}, { skip: !sid });

  if (loading || !p) return <Spinner />;

  const terms = p.terms.map((x) => ({ ...x, label: `${t('G{g}', { g: x.grade })} · ${t('T{n}', { n: x.term })}` }));
  const years = [...new Set(p.subjects.map((s) => s.year))];
  const subjMap = {};
  for (const s of p.subjects) (subjMap[s.subject] ??= { subject: t(s.subject) })[t('Grade {g}', { g: s.grade })] = s.average;
  const subjData = Object.values(subjMap);
  const gradeKeys = [...new Set(p.subjects.map((s) => t('Grade {g}', { g: s.grade })))];

  return (
    <>
      <PageHeader title={t('progress')} subtitle={t('Compare performance from Grade 3 to Grade 5 and spot students who need help')} icon={TrendingUp} />

      <div className="mb-6 grid gap-6 md:grid-cols-3">
        <Card title={<span className="flex items-center gap-2 text-rose-600"><AlertTriangle size={16} /> {t('needSupport')}</span>}>
          <List items={a?.needSupport} field="average" tone="red" suffix="%" />
        </Card>
        <Card title={<span className="flex items-center gap-2 text-emerald-600"><TrendingUp size={16} /> {t('improving')} (≥ +5)</span>}>
          <List items={a?.improving} field="change" tone="green" />
        </Card>
        <Card title={<span className="flex items-center gap-2 text-amber-600"><TrendingDown size={16} /> {t('declining')} (≤ −5)</span>}>
          <List items={a?.declining} field="change" tone="amber" />
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t('Class average – every term, every grade')}>
          {terms.length ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={terms} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(20,33,92,.08)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line dataKey="average" stroke="#2e4bd8" strokeWidth={3} dot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <Empty text={t('No marks yet')} />
          )}
        </Card>
        <Card title={t('Subject averages by grade')}>
          {subjData.length ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={subjData} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(20,33,92,.08)" />
                <XAxis dataKey="subject" tick={{ fontSize: 10 }} interval={0} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                {gradeKeys.map((g, i) => (
                  <Bar key={g} dataKey={g} fill={PALETTE[i % 3]} radius={[4, 4, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Empty text={t('No marks yet')} />
          )}
        </Card>

        <Card title={t('Compare one student across the years')} className="lg:col-span-2">
          <div className="mb-4 max-w-sm">
            <StudentSelect value={sid} onChange={setSid} />
          </div>
          {!sid ? (
            <Empty text={t('Choose a student')} />
          ) : !st ? (
            <Spinner />
          ) : !st.terms.length ? (
            <Empty text={t('No marks for this student yet')} />
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={st.terms.map((x) => ({ ...x, label: `${t('G{g}', { g: x.grade })} ${t('T{n}', { n: x.term })}` }))} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(20,33,92,.08)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v, n, x) => [v, x.payload.name]} />
                  <Line dataKey="average" stroke="#e4579a" strokeWidth={3} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
              <div className="table-wrap">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>{t('subject')}</th>
                      {years.map((y) => (
                        <th key={y} className="text-center">
                          {y}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...new Set(st.subjects.map((s) => s.subject))].map((sub) => (
                      <tr key={sub}>
                        <td className="font-medium">{t(sub)}</td>
                        {years.map((y) => (
                          <td key={y} className="text-center">
                            {st.subjects.find((s) => s.subject === sub && s.year === y)?.average ?? '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>

        {p.attendance.length > 0 && (
          <Card title={t('Attendance by year')} className="lg:col-span-2">
            <div className="grid gap-4 sm:grid-cols-3">
              {p.attendance.map((x) => (
                <div key={x.year} className="rounded-2xl bg-white/50 p-4">
                  <div className="text-sm text-ink/55">
                    {t('Grade {g} – {y}', { g: x.grade, y: x.year })}
                  </div>
                  <div className="text-3xl font-extrabold">{x.percentage}%</div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
