import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { NotebookText, Plus, Pencil, Copy, Trash2, Printer, BookOpen, Search } from 'lucide-react';
import api, { errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import useFetch, { monthShort } from '../utils/useFetch';
import { Badge, Card, Empty, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { L, fmtPlanDate } from '../components/LessonPlanSheet';

function BookDialog({ open, onClose, subjects }) {
  const { year, settings, t } = useApp();
  const navigate = useNavigate();
  const [f, setF] = useState(null);
  if (open && !f)
    setF({
      subject: subjects[0] || 'මව්බස',
      from: '',
      to: '',
      cover: true,
      year: String(year?.year || new Date().getFullYear()),
      grade: String(year?.grade || ''),
      className: year?.class_name || '',
      teacher: settings?.teacher_name || '',
      school: settings?.school_name || '',
    });
  if (!open || !f) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const go = () => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v !== '' && v !== false));
    navigate(`/lesson-plans/book?${q}`);
  };
  return (
    <Modal open onClose={() => { setF(null); onClose(); }} title={t('Print lesson plan book')} wide>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t('subject')}>
          <input className="input font-sinhala" list="book-subjects" value={f.subject} onChange={set('subject')} />
          <datalist id="book-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
        </Field>
        <Field label={t('From date')}>
          <input type="date" className="input" value={f.from} onChange={set('from')} />
        </Field>
        <Field label={t('To date')}>
          <input type="date" className="input" value={f.to} onChange={set('to')} />
        </Field>
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={f.cover} onChange={set('cover')} className="accent-brand-600" /> {t('Include the cover page')}
      </label>
      {f.cover && (
        <div className="mt-3 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
          <Field label={t('Year on cover')}><input className="input" value={f.year} onChange={set('year')} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('grade')}><input className="input" value={f.grade} onChange={set('grade')} /></Field>
            <Field label={t('Class')}><input className="input" value={f.className} onChange={set('className')} /></Field>
          </div>
          <Field label={t('Teacher name (as on cover)')}><input className="input font-sinhala" value={f.teacher} onChange={set('teacher')} placeholder="E.M.D.K.අබේකෝන්" /></Field>
          <Field label={t('School (as on cover)')}><input className="input font-sinhala" value={f.school} onChange={set('school')} placeholder="මප/විල්/... ප්‍රා.වි" /></Field>
        </div>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-secondary" onClick={() => { setF(null); onClose(); }}>{t('cancel')}</button>
        <button className="btn-primary" onClick={go}><BookOpen size={16} /> {t('Open book')}</button>
      </div>
    </Modal>
  );
}

export default function LessonPlans() {
  const { yearId, year, t } = useApp();
  const [subject, setSubject] = useState('');
  const [month, setMonth] = useState('');
  const [q, setQ] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const params = { yearId, ...(subject ? { subject } : {}) };
  if (month) {
    const [y, m] = month.split('-').map(Number);
    params.from = `${month}-01`;
    params.to = new Date(y, m, 0).toLocaleDateString('en-CA');
  }
  const { data, loading, reload } = useFetch('/lesson-plans', params, { skip: !yearId });
  const { data: subjects } = useFetch('/lesson-plans/meta/subjects');

  const list = useMemo(() => {
    if (!data) return [];
    const x = q.toLowerCase();
    return x ? data.filter((p) => [p.subject, p.unit, p.competency, p.learning_outcome].some((v) => (v || '').toLowerCase().includes(x))) : data;
  }, [data, q]);

  const remove = async (p) => {
    if (!window.confirm(t('Delete the lesson plan for {d}? This cannot be undone.', { d: fmtPlanDate(p.date) }))) return;
    try {
      await api.delete(`/lesson-plans/${p.id}`);
      toast.success(t('Deleted'));
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader title={t('lessonPlans')} subtitle={`${L.title}${year ? ` · ${t('Grade {g} – {y}', { g: year.grade, y: year.year })}` : ''}`} icon={NotebookText}>
        <button className="btn-secondary" onClick={() => setBookOpen(true)} disabled={!data?.length}>
          <Printer size={16} /> {t('Print book')}
        </button>
        <Link to="/lesson-plans/new" className="btn-primary">
          <Plus size={16} /> {t('New lesson plan')}
        </Link>
      </PageHeader>

      <Card bodyClass="">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-4">
          <div className="relative w-full max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9 font-sinhala" placeholder={t('Search unit, competency…')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="input w-auto font-sinhala" value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">{t('All subjects')}</option>
            {(subjects || []).map((s) => <option key={s}>{s}</option>)}
          </select>
          <input type="month" className="input w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
          {(subject || month) && (
            <button className="btn-ghost text-xs" onClick={() => { setSubject(''); setMonth(''); }}>{t('Clear')}</button>
          )}
          <span className="ml-auto text-sm text-slate-500">{t('{n} plan(s)', { n: list.length })}</span>
        </div>

        {loading ? (
          <Spinner />
        ) : !list.length ? (
          <Empty text={data?.length ? t('No lesson plans match') : t('No lesson plans yet. Write your first one!')}>
            {!data?.length && (
              <Link to="/lesson-plans/new" className="btn-primary mt-2"><Plus size={16} /> {t('New lesson plan')}</Link>
            )}
          </Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {list.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-4 px-4 py-3 hover:bg-slate-50/60">
                <Link to={`/lesson-plans/${p.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-50 text-center text-brand-700">
                    <div>
                      <div className="text-lg font-extrabold leading-none">{p.date.slice(8)}</div>
                      <div className="text-[10px] font-semibold uppercase">{monthShort(p.date)}</div>
                    </div>
                  </div>
                  <div className="min-w-0 font-sinhala">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="brand">{p.subject}</Badge>
                      <span className="truncate font-semibold">{p.unit || '—'}</span>
                      {p.status === 'draft' && <Badge tone="amber">{t('Draft')}</Badge>}
                    </div>
                    <div className="mt-0.5 line-clamp-1 text-sm text-slate-500">{p.learning_outcome || p.competency || ''}</div>
                  </div>
                </Link>
                <div className="flex items-center gap-1">
                  <Link to={`/lesson-plans/${p.id}`} className="btn-ghost" title={t('View & print')}><Printer size={15} /></Link>
                  <Link to={`/lesson-plans/${p.id}/edit`} className="btn-ghost" title={t('edit')}><Pencil size={15} /></Link>
                  <Link to={`/lesson-plans/new?copy=${p.id}`} className="btn-ghost" title={t('Copy to a new date')}><Copy size={15} /></Link>
                  <button className="btn-ghost hover:text-rose-600" onClick={() => remove(p)} title={t('delete')}><Trash2 size={15} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <BookDialog open={bookOpen} onClose={() => setBookOpen(false)} subjects={subjects || []} />
    </>
  );
}
