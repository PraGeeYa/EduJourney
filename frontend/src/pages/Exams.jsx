import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ClipboardList, Plus, Pencil, Trash2, ChevronRight } from 'lucide-react';
import api, { errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import useFetch, { fmtDate } from '../utils/useFetch';
import { Badge, Card, Empty, Field, Modal, PageHeader, Spinner } from '../components/ui';

export default function Exams() {
  const { yearId, year, t } = useApp();
  const { data, loading, reload } = useFetch('/exams', { yearId }, { skip: !yearId });
  const { data: students } = useFetch('/students', { yearId }, { skip: !yearId });
  const [editing, setEditing] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing.id) await api.put(`/exams/${editing.id}`, editing);
      else await api.post('/exams', editing, { params: { yearId } });
      toast.success(t('Exam saved'));
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const remove = async (ex) => {
    if (!window.confirm(t('Delete "{name}" and ALL its marks? This cannot be undone.', { name: ex.name }))) return;
    await api.delete(`/exams/${ex.id}`);
    toast.success(t('Exam deleted'));
    reload();
  };

  const total = students?.length || 0;

  return (
    <>
      <PageHeader title={t('exams')} subtitle={year ? t('Grade {g} – {y}', { g: year.grade, y: year.year }) : ''} icon={ClipboardList}>
        <button className="btn-primary" onClick={() => setEditing({ term: 1, max_marks: 100 })}>
          <Plus size={16} /> {t('New exam')}
        </button>
      </PageHeader>

      {loading ? (
        <Spinner />
      ) : !data?.length ? (
        <Card>
          <Empty text={t('Create your first exam (e.g. First Term Test) to start entering marks')} />
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {[1, 2, 3].map((term) => (
            <div key={term}>
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-400">{t('Term {n}', { n: term })}</h3>
              <div className="space-y-3">
                {data.filter((e) => e.term === term).length === 0 && <div className="rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">{t('No exams')}</div>}
                {data
                  .filter((e) => e.term === term)
                  .map((ex) => {
                    const pct = total ? Math.round((ex.students_marked / total) * 100) : 0;
                    return (
                      <div key={ex.id} className="card group p-4">
                        <div className="flex items-start gap-2">
                          <Link to={`/exams/${ex.id}`} className="min-w-0 flex-1">
                            <div className="font-semibold group-hover:text-brand-700">{ex.name}</div>
                            <div className="text-xs text-slate-500">
                              {fmtDate(ex.exam_date)} · {t('out of {n}', { n: ex.max_marks })}
                            </div>
                          </Link>
                          <button className="btn-ghost" onClick={() => setEditing({ ...ex })}>
                            <Pencil size={14} />
                          </button>
                          <button className="btn-ghost hover:text-rose-600" onClick={() => remove(ex)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <div className="mt-3 flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div className={`h-full rounded-full ${pct === 100 ? 'bg-emerald-500' : 'bg-brand-500'}`} style={{ width: `${pct}%` }} />
                          </div>
                          <Badge tone={pct === 100 ? 'green' : 'amber'}>
                            {ex.students_marked}/{total}
                          </Badge>
                        </div>
                        <Link to={`/exams/${ex.id}`} className="mt-3 flex items-center text-sm font-semibold text-brand-600">
                          {t('enterMarks')} <ChevronRight size={16} />
                        </Link>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? t('Edit exam') : t('New exam')}>
        {editing && (
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label={t('Exam name') + ' *'} className="sm:col-span-2">
              <input className="input" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder={t('e.g. First Term Test')} required />
            </Field>
            <Field label={t('term') + ' *'}>
              <select className="input" value={editing.term} onChange={(e) => setEditing({ ...editing, term: Number(e.target.value) })}>
                {[1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {t('Term {n}', { n })}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('date')}>
              <input className="input" type="date" value={editing.exam_date || ''} onChange={(e) => setEditing({ ...editing, exam_date: e.target.value })} />
            </Field>
            <Field label={t('Maximum marks per subject')}>
              <input className="input" type="number" min="1" max="999" value={editing.max_marks} onChange={(e) => setEditing({ ...editing, max_marks: Number(e.target.value) })} />
            </Field>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>
                {t('cancel')}
              </button>
              <button className="btn-primary">{t('save')}</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
