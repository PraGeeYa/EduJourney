import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Pencil, FileText, Archive, Phone, Cake, IdCard, Upload, Trash2, ArrowLeft, RotateCcw, HeartPulse } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
import api, { errMsg, fileUrl, openPdf } from '../api/client';
import { useApp } from '../context/AppContext';
import useFetch, { fmtDate } from '../utils/useFetch';
import CrudPage from '../components/CrudPage';
import { Avatar, Badge, Card, Empty, Modal, Spinner, Stars, Tabs } from '../components/ui';
import { ID_SECTIONS } from './StudentForm';
import { BEHAVIOUR_CFG, ACHIEVEMENT_CFG, MEETING_CFG, NOTE_CFG, STRENGTH_CFG, PLAN_CFG } from './RecordPages';

const age = (dob) => {
  if (!dob) return null;
  const d = new Date(dob);
  const n = new Date();
  let a = n.getFullYear() - d.getFullYear();
  if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--;
  return a;
};

function Overview({ s, analytics }) {
  const { t } = useApp();
  const terms = (analytics?.terms || []).map((x) => ({ ...x, label: `${t('G{g}', { g: x.grade })} ${t('T{n}', { n: x.term })}` }));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title={t('Academic progress (Grade 3 → 5)')}>
        {terms.length ? (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={terms} margin={{ left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(20,33,92,.08)" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v, n, p) => [v, p.payload.name]} />
              <Line dataKey="average" stroke="#2e4bd8" strokeWidth={3} dot={{ r: 5 }} name={t('average')} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <Empty text={t('No marks yet')} />
        )}
      </Card>
      <Card title={t('Attendance by year')}>
        {s.attendance.length ? (
          <div className="space-y-4">
            {s.attendance.map((a) => {
              const pct = a.total ? Math.round((a.present / a.total) * 100) : 0;
              return (
                <div key={a.year}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium">{t('Grade {g} – {y}', { g: a.grade, y: a.year })}</span>
                    <span className="text-ink/55">
                      {t('{p}/{n} days', { p: a.present, n: a.total })} · <b className={pct < 80 ? 'text-rose-600' : 'text-emerald-600'}>{pct}%</b>
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-ink/[.05]">
                    <div className={`h-full rounded-full ${pct < 80 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Empty text={t('No attendance yet')} />
        )}
      </Card>
      {ID_SECTIONS.map((sec) => (
        <Card key={sec.title} title={t(sec.title)}>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {sec.fields.map((f) => {
              const v = s[f.name];
              const shown = f.type === 'date' ? (v ? fmtDate(v) : '') : (f.type === 'select' || f.name === 'nationality') && v ? t(v) : v;
              return (
                <div key={f.name} className={f.full ? 'sm:col-span-2' : ''}>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink/40">{t(f.label)}</dt>
                  <dd className="text-sm">{shown || '-'}</dd>
                </div>
              );
            })}
          </dl>
        </Card>
      ))}
    </div>
  );
}

function MarksTab({ s }) {
  const { t } = useApp();
  if (!s.marks.length) return <Empty text={t('No marks recorded yet')} />;
  const groups = {};
  for (const m of s.marks) (groups[m.exam_id] ??= { name: m.name, year: m.year, grade: m.grade, term: m.term, rows: [] }).rows.push(m);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Object.entries(groups).map(([id, g]) => {
        const nums = g.rows.filter((r) => r.score != null).map((r) => r.score);
        const avg = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : '-';
        return (
          <Card
            key={id}
            title={g.name}
            action={
              <Badge tone="brand">
                {t('Grade {g} – {y}', { g: g.grade, y: g.year })} · {t('Term {n}', { n: g.term })}
              </Badge>
            }
            bodyClass=""
          >
            <table className="tbl">
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.subject}>
                    <td>{t(r.subject)}</td>
                    <td className="text-right font-semibold">{r.absent ? <Badge tone="amber">{t('AB')}</Badge> : r.score}</td>
                  </tr>
                ))}
                <tr className="bg-white/50 font-bold">
                  <td>{t('average')}</td>
                  <td className="text-right">{avg}</td>
                </tr>
              </tbody>
            </table>
          </Card>
        );
      })}
    </div>
  );
}

function SkillsTab({ s }) {
  const { t, settings } = useApp();
  const latestYear = s.skills.length ? Math.max(...s.skills.map((k) => k.year)) : null;
  const agg = {};
  for (const k of s.skills.filter((k) => k.year === latestYear)) (agg[k.skill] ??= []).push(k.rating);
  const data = Object.entries(agg).map(([skill, r]) => ({ skill: t(skill), rating: +(r.reduce((a, b) => a + b, 0) / r.length).toFixed(1) }));
  const LEVELS = ['', 'Beginning', 'Developing', 'Satisfactory', 'Good', 'Excellent'];

  const skillCfg = {
    title: 'Skill',
    endpoint: '/skills',
    columns: [
      { key: 'skill', label: 'Skill', render: (r) => <span className="font-medium">{t(r.skill)}</span> },
      { key: 'term', label: 'Term', render: (r) => `${t('Grade {g} – {y}', { g: r.grade, y: r.year })} · ${t('Term {n}', { n: r.term ?? '-' })}` },
      { key: 'rating', label: 'Rating', render: (r) => <span className="flex items-center gap-2"><Stars value={r.rating} /> <span className="text-xs text-ink/55">{t(LEVELS[r.rating])}</span></span> },
      { key: 'comment', label: 'Comment' },
    ],
    fields: [
      { name: 'skill', label: 'Skill', type: 'select', required: true, options: settings?.skills || [] },
      { name: 'term', label: 'Term', type: 'select', required: true, options: [1, 2, 3].map((n) => ({ value: n, label: t('Term {n}', { n }) })) },
      { name: 'rating', label: 'Rating (1–5)', type: 'select', required: true, options: [1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n} – ${t(LEVELS[n])}` })) },
      { name: 'comment', label: 'Comment', type: 'textarea' },
    ],
    defaults: { term: 1, rating: 3 },
    searchable: false,
  };

  return (
    <div className="space-y-6">
      {data.length > 0 && (
        <Card title={t('Skill profile – {y}', { y: latestYear })}>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={data}>
              <PolarGrid />
              <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11 }} />
              <PolarRadiusAxis domain={[0, 5]} tick={false} axisLine={false} />
              <Radar dataKey="rating" stroke="#2e4bd8" fill="#2e4bd8" fillOpacity={0.35} />
            </RadarChart>
          </ResponsiveContainer>
        </Card>
      )}
      <Card title={t('Skills assessment')} bodyClass="">
        <CrudPage {...skillCfg} studentId={s.id} embedded />
      </Card>
    </div>
  );
}

const PORTFOLIO_CATEGORIES = ['Drawing', 'Certificate', 'Photograph', 'Activity', 'Writing', 'Other'];

function Portfolio({ s, reload }) {
  const { t, yearId } = useApp();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Drawing');

  const upload = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title);
      fd.append('category', category);
      await api.post(`/students/${s.id}/portfolio`, fd, { params: { yearId } });
      toast.success(t('Added to portfolio'));
      setOpen(false);
      setFile(null);
      setTitle('');
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };
  const remove = async (item) => {
    if (!window.confirm(t('Remove this item from the portfolio?'))) return;
    await api.delete(`/students/${s.id}/portfolio/${item.id}`);
    reload();
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button className="btn-primary" onClick={() => setOpen(true)}>
          <Upload size={16} /> {t('Add item')}
        </button>
      </div>
      {!s.portfolio.length ? (
        <Empty text={t('Store drawings, certificates, photos and activities here')} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {s.portfolio.map((p) => {
            const isPdf = p.file_path.endsWith('.pdf');
            return (
              <div key={p.id} className="card group overflow-hidden">
                <a href={fileUrl(p.file_path)} target="_blank" rel="noreferrer" className="block aspect-[4/3] bg-ink/[.05]">
                  {isPdf ? (
                    <div className="grid h-full place-items-center text-ink/40">
                      <FileText size={40} />
                    </div>
                  ) : (
                    <img src={fileUrl(p.file_path)} alt={p.title} className="h-full w-full object-cover" />
                  )}
                </a>
                <div className="flex items-center gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{p.title}</div>
                    <div className="text-xs text-ink/55">
                      {t(p.category)} · {fmtDate(p.created_at?.slice(0, 10))}
                    </div>
                  </div>
                  <button className="btn-ghost opacity-0 group-hover:opacity-100" onClick={() => remove(p)} title={t('delete')}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={t('Add portfolio item')}>
        <form onSubmit={upload} className="space-y-4">
          <input className="input" placeholder={t("Title (e.g. 'My family' drawing)")} value={title} onChange={(e) => setTitle(e.target.value)} required />
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {PORTFOLIO_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(c)}
              </option>
            ))}
          </select>
          <input className="input" type="file" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files[0])} required />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
              {t('cancel')}
            </button>
            <button className="btn-primary">{t('Upload')}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default function StudentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { yearId, t } = useApp();
  const { data: s, loading, reload } = useFetch(`/students/${id}`);
  const { data: analytics } = useFetch(`/analytics/student/${id}`);
  const [tab, setTab] = useState('overview');
  const [reportOpen, setReportOpen] = useState(false);
  const [rep, setRep] = useState({ term: '', comment: '' });

  if (loading || !s) return <Spinner />;

  const archive = async () => {
    const reason = window.prompt(t('Reason for archiving (e.g. Left school):'), t('Left school'));
    if (reason === null) return;
    try {
      await api.post(`/students/${s.id}/archive`, { reason });
      toast.success(t('Student archived'));
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const restore = async () => {
    await api.post(`/students/${s.id}/restore`, {}, { params: { yearId } });
    toast.success(t('Student restored to the selected year'));
    reload();
  };

  const tabs = [
    { value: 'overview', label: t('Overview') },
    { value: 'marks', label: t('Marks') },
    { value: 'skills', label: t('Skills') },
    { value: 'strengths', label: t('Strengths & plans') },
    { value: 'behaviour', label: t('behaviour') },
    { value: 'achievements', label: t('achievements') },
    { value: 'portfolio', label: t('Portfolio') },
    { value: 'meetings', label: t('Parent meetings') },
    { value: 'notes', label: t('Private notes') },
  ];

  return (
    <div>
      <button className="btn-ghost no-print mb-3" onClick={() => navigate(-1)}>
        <ArrowLeft size={16} /> {t('Back')}
      </button>
      <div className="card mb-6 overflow-hidden !rounded-[28px]">
        <div className="ink-hero relative h-28 overflow-hidden">
          <div className="ink-hero-blob ink-hero-a" />
          <div className="ink-hero-blob ink-hero-b" />
        </div>
        <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end">
          <div className="relative z-10 -mt-12 w-fit rounded-full bg-white p-1 shadow-[0_10px_24px_-12px_rgba(20,33,92,.6)]">
            <Avatar student={s} size={96} />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold">{s.full_name}</h1>
              {s.status !== 'active' && <Badge tone="amber">{t(s.status)}</Badge>}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/55">
              <span className="flex items-center gap-1">
                <IdCard size={14} /> {t('Adm.')} {s.admission_no}
              </span>
              {s.date_of_birth && (
                <span className="flex items-center gap-1">
                  <Cake size={14} /> {fmtDate(s.date_of_birth)} ({t('{n} yrs', { n: age(s.date_of_birth) })})
                </span>
              )}
              {s.guardian_phone && (
                <a href={`tel:${s.guardian_phone}`} className="flex items-center gap-1 hover:text-brand-600">
                  <Phone size={14} /> {s.guardian_name || t('Guardian')}: {s.guardian_phone}
                </a>
              )}
              {(s.medical_notes || s.special_needs) && (
                <span className="flex items-center gap-1 text-rose-600">
                  <HeartPulse size={14} /> {t('Health / learning note')}
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {s.years.map((y) => (
                <Badge key={y.id} tone="brand">
                  {t('Grade {g} – {y}', { g: y.grade, y: y.year })}
                </Badge>
              ))}
            </div>
          </div>
          <div className="no-print flex flex-wrap gap-2">
            <Link to={`/students/${s.id}/edit`} className="btn-secondary">
              <Pencil size={16} /> {t('edit')}
            </Link>
            <button className="btn-primary" onClick={() => setReportOpen(true)}>
              <FileText size={16} /> {t('Report card')}
            </button>
            {s.status === 'active' ? (
              <button className="btn-secondary" onClick={archive}>
                <Archive size={16} /> {t('Archive')}
              </button>
            ) : (
              <button className="btn-secondary" onClick={restore}>
                <RotateCcw size={16} /> {t('Restore')}
              </button>
            )}
          </div>
        </div>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'overview' && <Overview s={s} analytics={analytics} />}
      {tab === 'marks' && <MarksTab s={s} />}
      {tab === 'skills' && <SkillsTab s={s} />}
      {tab === 'strengths' && (
        <div className="space-y-6">
          <Card title={t('strengths')} bodyClass="">
            <CrudPage {...STRENGTH_CFG} studentId={s.id} embedded />
          </Card>
          <Card title={t('Improvement plans')} bodyClass="">
            <CrudPage {...PLAN_CFG} studentId={s.id} embedded />
          </Card>
        </div>
      )}
      {tab === 'behaviour' && (
        <Card bodyClass="">
          <CrudPage {...BEHAVIOUR_CFG} studentId={s.id} embedded />
        </Card>
      )}
      {tab === 'achievements' && (
        <Card bodyClass="">
          <CrudPage {...ACHIEVEMENT_CFG} studentId={s.id} embedded />
        </Card>
      )}
      {tab === 'portfolio' && <Portfolio s={s} reload={reload} />}
      {tab === 'meetings' && (
        <Card bodyClass="">
          <CrudPage {...MEETING_CFG} studentId={s.id} embedded />
        </Card>
      )}
      {tab === 'notes' && (
        <Card bodyClass="">
          <CrudPage {...NOTE_CFG} studentId={s.id} embedded />
        </Card>
      )}

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title={t('Generate report card')}>
        <div className="space-y-4">
          <label className="block">
            <span className="label">{t('term')}</span>
            <select className="input" value={rep.term} onChange={(e) => setRep({ ...rep, term: e.target.value })}>
              <option value="">{t('Whole year')}</option>
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {t('Term {n}', { n })}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label">{t("Teacher's comment")}</span>
            <textarea className="input min-h-[90px]" value={rep.comment} onChange={(e) => setRep({ ...rep, comment: e.target.value })} placeholder={t('e.g. Shows great improvement in Mathematics…')} />
          </label>
          <p className="text-xs text-ink/40">{t('The PDF report card is printed in English.')}</p>
          <div className="flex justify-end gap-2">
            <button className="btn-secondary" onClick={() => setReportOpen(false)}>
              {t('cancel')}
            </button>
            <button
              className="btn-primary"
              onClick={() => {
                openPdf(`/reports/student/${s.id}/pdf`, { yearId, term: rep.term || undefined, comment: rep.comment || undefined }).catch((e) => toast.error(errMsg(e)));
                setReportOpen(false);
              }}
            >
              <FileText size={16} /> {t('Open PDF')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
