import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowUpCircle, ArrowRight, Archive } from 'lucide-react';
import api, { errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import { Avatar, Card, Empty, PageHeader, Spinner } from '../components/ui';

export default function Promotion() {
  const { years, loadYears, setYearId, t } = useApp();
  const current = years.find((y) => y.is_current);
  const [students, setStudents] = useState(null);
  const [selected, setSelected] = useState([]);
  const [target, setTarget] = useState({ year: '', grade: '' });
  const [archiveOthers, setArchiveOthers] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!current) return;
    setTarget({ year: current.year + 1, grade: current.grade + 1 });
    api.get('/students', { params: { yearId: current.id } }).then((r) => {
      const list = r.data.slice().sort((a, b) => (a.index_no ?? 999) - (b.index_no ?? 999));
      setStudents(list);
      setSelected(list.map((s) => s.id));
    });
  }, [current]);

  if (!current) return <Spinner />;
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const finalGrade = current.grade >= 5;

  const promote = async () => {
    if (!window.confirm(t('Promote {n} student(s) from Grade {g1} ({y1}) to Grade {g2} ({y2})?', { n: selected.length, g1: current.grade, y1: current.year, g2: target.grade, y2: target.year }) + '\n\n' + t('All Grade {g} records stay available.', { g: current.grade }))) return;
    setBusy(true);
    try {
      const r = await api.post('/years/promote', { fromYearId: current.id, toYear: Number(target.year), toGrade: Number(target.grade), studentIds: selected, archiveOthers });
      toast.success(t('{n} student(s) promoted to Grade {g}', { n: r.data.promoted, g: target.grade }) + (r.data.archived ? ' · ' + t('{n} archived', { n: r.data.archived }) : ''));
      const ys = await loadYears();
      setYearId(ys.find((y) => y.is_current).id);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const archiveBatch = async () => {
    if (!window.confirm(t('Archive the whole Grade {g} batch? Their records are kept in the Student Archive.', { g: current.grade }))) return;
    const r = await api.post(`/years/${current.id}/archive-batch`, { reason: `Completed Grade ${current.grade} (${current.year})` });
    toast.success(t('{n} archived', { n: r.data.archived }));
    setStudents([]);
  };

  return (
    <>
      <PageHeader title={t('promotion')} subtitle={t('Move the class to the next grade at the end of the year')} icon={ArrowUpCircle} />

      <div className="mb-6 grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
        <Card>
          <div className="text-xs font-bold uppercase text-slate-400">{t('From (current)')}</div>
          <div className="text-2xl font-extrabold">{t('Grade {g}', { g: current.grade })}</div>
          <div className="text-slate-500">{current.year}</div>
        </Card>
        <ArrowRight className="mx-auto text-brand-500" size={32} />
        <Card>
          <div className="text-xs font-bold uppercase text-slate-400">{t('To')}</div>
          <div className="mt-1 grid grid-cols-2 gap-3">
            <label>
              <span className="label">{t('grade')}</span>
              <input className="input" type="number" value={target.grade} onChange={(e) => setTarget({ ...target, grade: e.target.value })} />
            </label>
            <label>
              <span className="label">{t('year')}</span>
              <input className="input" type="number" value={target.year} onChange={(e) => setTarget({ ...target, year: e.target.value })} />
            </label>
          </div>
        </Card>
      </div>

      {finalGrade && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-800">
          <span className="flex-1">
            {t('This class is in Grade {g}. When the batch leaves primary school, you can archive everyone instead of promoting them.', { g: current.grade })}
          </span>
          <button className="btn-secondary" onClick={archiveBatch}>
            <Archive size={16} /> {t('Archive whole batch')}
          </button>
        </div>
      )}

      <Card
        title={`${t('Select students to promote')} (${selected.length}/${students?.length || 0})`}
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-xs" onClick={() => setSelected(students.map((s) => s.id))}>
              {t('Select all')}
            </button>
            <button className="btn-ghost text-xs" onClick={() => setSelected([])}>
              {t('None')}
            </button>
          </div>
        }
      >
        {!students ? (
          <Spinner />
        ) : !students.length ? (
          <Empty text={t('No active students in the current year')} />
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {students.map((s) => (
              <label key={s.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${selected.includes(s.id) ? 'border-brand-300 bg-brand-50' : 'border-slate-200'}`}>
                <input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggle(s.id)} className="h-4 w-4 accent-brand-600" />
                <Avatar student={s} size={30} />
                <span className="truncate text-sm font-medium">{s.full_name}</span>
              </label>
            ))}
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={archiveOthers} onChange={(e) => setArchiveOthers(e.target.checked)} className="accent-brand-600" />
            {t('Archive students who are not selected')}
          </label>
          <button className="btn-primary ml-auto" disabled={busy || !selected.length || !target.year || !target.grade} onClick={promote}>
            <ArrowUpCircle size={16} /> {busy ? t('Promoting…') : t('Promote to Grade {g}', { g: target.grade })}
          </button>
        </div>
      </Card>
    </>
  );
}
