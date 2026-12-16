import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Printer, Copy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import useFetch from '../utils/useFetch';
import { Empty, Spinner } from '../components/ui';
import { CoverSheet, PlanSheet } from '../components/LessonPlanSheet';

// One lesson plan, exactly like the paper page – ready to print or "Save as PDF"
export function LessonPlanView() {
  const { t } = useApp();
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: plan, loading } = useFetch(`/lesson-plans/${id}`);
  if (loading || !plan) return <Spinner />;
  return (
    <>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <button className="btn-ghost" onClick={() => navigate('/lesson-plans')}>
          <ArrowLeft size={16} /> {t('All lesson plans')}
        </button>
        <div className="ml-auto flex gap-2">
          <Link to={`/lesson-plans/new?copy=${plan.id}`} className="btn-secondary"><Copy size={16} /> {t('Copy')}</Link>
          <Link to={`/lesson-plans/${plan.id}/edit`} className="btn-secondary"><Pencil size={16} /> {t('edit')}</Link>
          <button className="btn-primary" onClick={() => window.print()}><Printer size={16} /> {t('Print / Save PDF')}</button>
        </div>
      </div>
      <PlanSheet plan={plan} />
    </>
  );
}

// Cover page + many lesson plans, one per A4 page
export function LessonPlanBook() {
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const { yearId, t } = useApp();
  const params = { yearId };
  if (sp.get('subject')) params.subject = sp.get('subject');
  if (sp.get('from')) params.from = sp.get('from');
  if (sp.get('to')) params.to = sp.get('to');
  const { data, loading } = useFetch('/lesson-plans', params, { skip: !yearId });
  const plans = (data || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const cover = {
    year: sp.get('year'),
    subject: sp.get('subject'),
    grade: sp.get('grade'),
    className: sp.get('className'),
    teacher: sp.get('teacher'),
    school: sp.get('school'),
  };

  return (
    <>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <button className="btn-ghost" onClick={() => navigate('/lesson-plans')}>
          <ArrowLeft size={16} /> {t('All lesson plans')}
        </button>
        <span className="text-sm text-slate-500">
          {t('{n} plan(s)', { n: plans.length })}{sp.get('cover') ? ` + ${t('cover')}` : ''} · {t('each prints on its own A4 page')}
        </span>
        <button className="btn-primary ml-auto" onClick={() => window.print()} disabled={!plans.length && !sp.get('cover')}>
          <Printer size={16} /> {t('Print / Save PDF')}
        </button>
      </div>
      {loading ? (
        <Spinner />
      ) : (
        <div className="lp-stack flex flex-col gap-8">
          {sp.get('cover') && <CoverSheet cover={cover} />}
          {plans.map((p) => (
            <PlanSheet key={p.id} plan={p} />
          ))}
          {!plans.length && <Empty text={t('No lesson plans for this subject / date range')} />}
        </div>
      )}
    </>
  );
}
