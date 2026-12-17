import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { GraduationCap, Plus, Trash2, Save } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import useFetch, { fmtDate } from '../utils/useFetch';
import { Avatar, Badge, Card, Empty, Modal, PageHeader, Spinner, Tabs } from '../components/ui';

function ScoreEntry({ paper, cutoff, onChanged }) {
  const { t } = useApp();
  const [rows, setRows] = useState(null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    api.get(`/scholarship/${paper.id}/scores`).then((r) => {
      setRows(r.data.students);
      setDirty(false);
    });
  }, [paper.id]);
  const set = (id, k, v) => {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [k]: v.replace(/[^\d.]/g, '') } : r)));
    setDirty(true);
  };
  const save = async () => {
    try {
      await api.put(`/scholarship/${paper.id}/scores`, { scores: rows.map((r) => ({ student_id: r.id, paper1: r.paper1, paper2: r.paper2 })) });
      const r = await api.get(`/scholarship/${paper.id}/scores`);
      setRows(r.data.students);
      setDirty(false);
      toast.success(t('Scores saved'));
      onChanged();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  if (!rows) return <Spinner />;
  return (
    <Card
      title={`${paper.title} · ${fmtDate(paper.paper_date)}`}
      action={
        <button className="btn-primary py-1.5" onClick={save} disabled={!dirty}>
          <Save size={15} /> {dirty ? t('save') : t('Saved')}
        </button>
      }
      bodyClass=""
    >
      <div className="table-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>{t('Student')}</th>
              <th className="text-center">{t('Paper I (100)')}</th>
              <th className="text-center">{t('Paper II (100)')}</th>
              <th className="text-center">{t('Total (200)')}</th>
              <th className="text-center">{t('Rank')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const p1 = r.paper1 === '' || r.paper1 == null ? null : Number(r.paper1);
              const p2 = r.paper2 === '' || r.paper2 == null ? null : Number(r.paper2);
              const total = p1 == null && p2 == null ? null : (p1 || 0) + (p2 || 0);
              return (
                <tr key={r.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <Avatar student={r} size={28} />
                      <span className="font-medium">{r.full_name}</span>
                    </div>
                  </td>
                  <td className="text-center">
                    <input className="mark-input" value={r.paper1 ?? ''} onChange={(e) => set(r.id, 'paper1', e.target.value)} />
                  </td>
                  <td className="text-center">
                    <input className="mark-input" value={r.paper2 ?? ''} onChange={(e) => set(r.id, 'paper2', e.target.value)} />
                  </td>
                  <td className="text-center">{total == null ? '-' : <Badge tone={total >= cutoff ? 'green' : 'slate'}>{total}</Badge>}</td>
                  <td className="text-center">{r.rank ?? '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ProgressView({ cutoff }) {
  const { yearId, t } = useApp();
  const { data, loading } = useFetch('/scholarship/progress/all', { yearId }, { skip: !yearId });
  if (loading || !data) return <Spinner />;
  if (!data.papers.length) return <Empty text={t('No practice papers yet')} />;
  const chart = data.papers.map((p, i) => {
    const vals = data.students.map((s) => s.totals[i]).filter((v) => v != null);
    return { name: p.title, average: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null, above: vals.filter((v) => v >= cutoff).length };
  });
  return (
    <div className="space-y-6">
      <Card title={t('Class average per practice paper (out of 200)')}>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={chart} margin={{ left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(20,33,92,.08)" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 200]} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line dataKey="average" stroke="#2e4bd8" strokeWidth={3} dot={{ r: 5 }} name={t('average')} />
            <Line dataKey="above" stroke="#10b981" strokeWidth={2} name={t('Students ≥ {n}', { n: cutoff })} yAxisId={0} />
          </LineChart>
        </ResponsiveContainer>
      </Card>
      <Card title={t('Student totals')} bodyClass="">
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('Student')}</th>
                {data.papers.map((p) => (
                  <th key={p.id} className="text-center">
                    {p.title}
                  </th>
                ))}
                <th className="text-center">{t('average')}</th>
              </tr>
            </thead>
            <tbody>
              {data.students
                .slice()
                .sort((a, b) => (b.average ?? -1) - (a.average ?? -1))
                .map((s) => (
                  <tr key={s.id}>
                    <td className="font-medium">{s.full_name}</td>
                    {s.totals.map((t, i) => (
                      <td key={i} className={`text-center ${t != null && t >= cutoff ? 'font-semibold text-emerald-600' : ''}`}>
                        {t ?? '-'}
                      </td>
                    ))}
                    <td className="text-center font-bold">{s.average ?? '-'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export default function Scholarship() {
  const { yearId, year, t } = useApp();
  const { data: papers, loading, reload } = useFetch('/scholarship', { yearId }, { skip: !yearId });
  const [sel, setSel] = useState(null);
  const [tab, setTab] = useState('papers');
  const [adding, setAdding] = useState(null);
  const [cutoff, setCutoff] = useState(() => Number(localStorage.getItem('scholarship_cutoff')) || 140);
  const [v, setV] = useState(0);

  const add = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post('/scholarship', { ...adding, academic_year_id: yearId });
      setAdding(null);
      await reload();
      setSel(r.data);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };
  const remove = async (p) => {
    if (!window.confirm(t('Delete "{name}" and its scores?', { name: p.title }))) return;
    await api.delete(`/scholarship/${p.id}`);
    if (sel?.id === p.id) setSel(null);
    reload();
  };

  return (
    <>
      <PageHeader title={t('scholarship')} subtitle={t('Grade 5 practice examinations – Paper I and Paper II')} icon={GraduationCap}>
        <label className="flex items-center gap-2 text-sm text-ink/65">
          {t('Target / cut-off')}
          <input
            className="input w-20 py-1.5"
            type="number"
            value={cutoff}
            onChange={(e) => {
              setCutoff(Number(e.target.value));
              localStorage.setItem('scholarship_cutoff', e.target.value);
            }}
          />
        </label>
        <button className="btn-primary" onClick={() => setAdding({ title: t('Model paper {n}', { n: (papers?.length || 0) + 1 }), paper_date: new Date().toLocaleDateString('en-CA') })}>
          <Plus size={16} /> {t('New practice paper')}
        </button>
      </PageHeader>
      {year && year.grade !== 5 && (
        <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-800">
          {t('The Grade 5 Scholarship Examination is in Grade 5. You can still start early practice in Grade {g}.', { g: year.grade })}
        </div>
      )}
      <Tabs tabs={[{ value: 'papers', label: t('Practice papers') }, { value: 'progress', label: t('Progress') }]} value={tab} onChange={setTab} />
      {tab === 'progress' ? (
        <ProgressView key={v} cutoff={cutoff} />
      ) : loading ? (
        <Spinner />
      ) : !papers?.length ? (
        <Card>
          <Empty text={t('Add a practice paper to start recording scores')} />
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <Card bodyClass="p-2" className="h-fit">
            {papers.map((p) => (
              <div key={p.id} className={`group flex items-center rounded-xl ${sel?.id === p.id ? 'bg-brand-50 text-brand-700' : 'hover:bg-white/60'}`}>
                <button className="flex-1 p-3 text-left" onClick={() => setSel(p)}>
                  <div className="text-sm font-semibold">{p.title}</div>
                  <div className="text-xs text-ink/55">{fmtDate(p.paper_date)}</div>
                </button>
                <button className="btn-ghost opacity-0 group-hover:opacity-100" onClick={() => remove(p)}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </Card>
          {sel ? <ScoreEntry paper={sel} cutoff={cutoff} onChanged={() => setV((x) => x + 1)} /> : <Card><Empty text={t('Select a practice paper')} /></Card>}
        </div>
      )}
      <Modal open={!!adding} onClose={() => setAdding(null)} title={t('New practice paper')}>
        {adding && (
          <form onSubmit={add} className="space-y-4">
            <input className="input" value={adding.title} onChange={(e) => setAdding({ ...adding, title: e.target.value })} required />
            <input className="input" type="date" value={adding.paper_date} onChange={(e) => setAdding({ ...adding, paper_date: e.target.value })} />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setAdding(null)}>
                {t('cancel')}
              </button>
              <button className="btn-primary">{t('Create')}</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
