import { useState } from 'react';
import toast from 'react-hot-toast';
import { FileText, FileSpreadsheet, Users, CalendarCheck, ClipboardList, Printer } from 'lucide-react';
import { download, errMsg, openPdf } from '../api/client';
import { useApp } from '../context/AppContext';
import useFetch, { today } from '../utils/useFetch';
import { StudentSelect } from '../components/CrudPage';
import { Card, Field, PageHeader } from '../components/ui';

function ReportCard({ icon: Icon, title, desc, tone, children }) {
  const { t } = useApp();
  return (
    <Card>
      <div className="flex gap-4">
        <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone}`}>
          <Icon size={22} />
        </div>
        <div className="flex-1">
          <h3 className="font-bold">{t(title)}</h3>
          <p className="mb-4 text-sm text-slate-500">{t(desc)}</p>
          {children}
        </div>
      </div>
    </Card>
  );
}

export default function Reports() {
  const { yearId, t } = useApp();
  const { data: exams } = useFetch('/exams', { yearId }, { skip: !yearId });
  const [sid, setSid] = useState('');
  const [term, setTerm] = useState('');
  const [comment, setComment] = useState('');
  const [examId, setExamId] = useState('');
  const [month, setMonth] = useState(today().slice(0, 7));
  const [bulkBusy, setBulkBusy] = useState(false);

  const run = (p) => p.catch((e) => toast.error(errMsg(e)));

  const allReports = async () => {
    setBulkBusy(true);
    await run(openPdf('/reports/class-reports.pdf', { yearId, term: term || undefined }));
    setBulkBusy(false);
  };

  return (
    <>
      <PageHeader title={t('reports')} subtitle={t('Download professional PDF and Excel reports')} icon={FileText} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ReportCard icon={FileText} title="Student report card (PDF)" desc="Marks, grades, position, attendance, skills, strengths and teacher comment." tone="bg-brand-50 text-brand-600">
          <div className="space-y-3">
            <StudentSelect value={sid} onChange={setSid} />
            <div className="grid grid-cols-2 gap-3">
              <select className="input" value={term} onChange={(e) => setTerm(e.target.value)}>
                <option value="">{t('Whole year')}</option>
                {[1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {t('Term {n}', { n })}
                  </option>
                ))}
              </select>
              <button className="btn-primary" disabled={!sid} onClick={() => run(openPdf(`/reports/student/${sid}/pdf`, { yearId, term: term || undefined, comment: comment || undefined }))}>
                {t('Open PDF')}
              </button>
            </div>
            <textarea className="input" placeholder={t("Teacher's comment (optional)")} value={comment} onChange={(e) => setComment(e.target.value)} />
            <button className="btn-secondary w-full" disabled={bulkBusy} onClick={allReports}>
              <Printer size={16} /> {bulkBusy ? t('Preparing…') : t('All report cards for the class (one PDF)')}
            </button>
          </div>
        </ReportCard>

        <ReportCard icon={ClipboardList} title="Class result sheet" desc="All students' marks, totals, averages and ranks for one exam." tone="bg-violet-50 text-violet-600">
          <div className="space-y-3">
            <select className="input" value={examId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">{t('Select an exam…')}</option>
              {(exams || []).map((e) => (
                <option key={e.id} value={e.id}>
                  {t('Term {n}', { n: e.term })} – {e.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <button className="btn-primary" disabled={!examId} onClick={() => run(openPdf(`/reports/exam/${examId}/pdf`))}>
                <FileText size={16} /> {t('PDF')}
              </button>
              <button className="btn-secondary" disabled={!examId} onClick={() => run(download(`/exams/${examId}/export`, 'class-results.xlsx'))}>
                <FileSpreadsheet size={16} /> {t('Excel')}
              </button>
            </div>
          </div>
        </ReportCard>

        <ReportCard icon={CalendarCheck} title="Monthly attendance register" desc="Day-by-day register with P / A / L / E codes and totals." tone="bg-emerald-50 text-emerald-600">
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <input type="month" className="input" value={month} onChange={(e) => setMonth(e.target.value)} />
            </Field>
            <button className="btn-secondary" onClick={() => run(download('/reports/attendance.xlsx', `attendance-${month}.xlsx`, { yearId, month }))}>
              <FileSpreadsheet size={16} /> {t('Excel')}
            </button>
          </div>
        </ReportCard>

        <ReportCard icon={Users} title="Student list" desc="Full identification details for every student in the class." tone="bg-amber-50 text-amber-600">
          <button className="btn-secondary" onClick={() => run(download('/reports/students.xlsx', 'students.xlsx', { yearId }))}>
            <FileSpreadsheet size={16} /> {t('Download Excel')}
          </button>
        </ReportCard>
      </div>
    </>
  );
}
