import { useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarRange, Plus, CheckCircle2, Trash2, Users } from 'lucide-react';
import api, { errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import { Badge, Card, Field, Modal, PageHeader } from '../components/ui';

export default function Years() {
  const { years, loadYears, setYearId, t } = useApp();
  const [adding, setAdding] = useState(null);

  const makeCurrent = async (y) => {
    if (!window.confirm(t('Make {y} (Grade {g}) the current academic year?', { y: y.year, g: y.grade }))) return;
    await api.post(`/years/${y.id}/current`);
    await loadYears();
    setYearId(y.id);
    toast.success(t('Current year updated'));
  };
  const remove = async (y) => {
    if (!window.confirm(t('Delete academic year {y}?', { y: y.year }))) return;
    try {
      await api.delete(`/years/${y.id}`);
      loadYears();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const add = async (e) => {
    e.preventDefault();
    try {
      await api.post('/years', adding);
      setAdding(null);
      loadYears();
      toast.success(t('Year added'));
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const last = years[years.length - 1];

  return (
    <>
      <PageHeader title={t('years')} subtitle={t('One batch of students – Grade 3, Grade 4 and Grade 5')} icon={CalendarRange}>
        <button className="btn-primary" onClick={() => setAdding({ year: (last?.year || new Date().getFullYear()) + 1, grade: Math.min(13, (last?.grade || 2) + 1), class_name: last?.class_name || 'A' })}>
          <Plus size={16} /> {t('Add year')}
        </button>
      </PageHeader>

      <div className="relative grid gap-6 md:grid-cols-3">
        {years.map((y, i) => (
          <Card key={y.id} className={y.is_current ? 'ring-2 ring-brand-500' : ''}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{t('Year {n}', { n: i + 1 })}</div>
                <div className="mt-1 text-3xl font-extrabold text-slate-900">{t('Grade {g}', { g: y.grade })}</div>
                <div className="text-slate-500">
                  {t('Academic year {y} · Class {c}', { y: y.year, c: y.class_name })}
                </div>
              </div>
              {y.is_current && <Badge tone="brand">{t('current')}</Badge>}
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
              <Users size={16} /> {t('{n} students', { n: y.student_count })}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
              {[1, 2, 3].map((n) => (
                <div key={n} className="rounded-lg bg-slate-50 py-2 font-semibold text-slate-500">
                  {t('Term {n}', { n })}
                </div>
              ))}
            </div>
            <div className="mt-5 flex gap-2">
              <button className="btn-secondary flex-1" onClick={() => setYearId(y.id)}>
                {t('View')}
              </button>
              {!y.is_current && (
                <>
                  <button className="btn-secondary" onClick={() => makeCurrent(y)} title={t('Make current')}>
                    <CheckCircle2 size={16} />
                  </button>
                  <button className="btn-ghost hover:text-rose-600" onClick={() => remove(y)} title={t('delete')}>
                    <Trash2 size={16} />
                  </button>
                </>
              )}
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-sm text-slate-500">
        {t('To move the class to the next grade (keeping all previous records), use Grade Promotion. Use the year selector at the top of every page to look at earlier years.')}
      </p>

      <Modal open={!!adding} onClose={() => setAdding(null)} title={t('Add academic year')}>
        {adding && (
          <form onSubmit={add} className="grid gap-4 sm:grid-cols-3">
            <Field label={t('year')}>
              <input className="input" type="number" value={adding.year} onChange={(e) => setAdding({ ...adding, year: Number(e.target.value) })} required />
            </Field>
            <Field label={t('grade')}>
              <input className="input" type="number" min="1" max="13" value={adding.grade} onChange={(e) => setAdding({ ...adding, grade: Number(e.target.value) })} required />
            </Field>
            <Field label={t('Class')}>
              <input className="input" value={adding.class_name} onChange={(e) => setAdding({ ...adding, class_name: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 sm:col-span-3">
              <button type="button" className="btn-secondary" onClick={() => setAdding(null)}>
                {t('cancel')}
              </button>
              <button className="btn-primary">{t('add')}</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
