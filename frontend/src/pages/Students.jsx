import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Users, UserPlus, Upload, Download, Search, LayoutGrid, List } from 'lucide-react';
import api, { download, errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import useFetch, { fmtDate } from '../utils/useFetch';
import { Avatar, Badge, Card, Empty, Modal, PageHeader, Spinner } from '../components/ui';

export function ImportStudents({ open, onClose, onDone }) {
  const { yearId, t } = useApp();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await api.post('/students/import', fd, { params: { yearId } });
      toast.success(t('{n} student(s) imported', { n: r.data.added }) + (r.data.skipped.length ? ' · ' + t('{n} skipped (already exist)', { n: r.data.skipped.length }) : ''));
      onDone();
      onClose();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={t('Import students from Excel')}>
      <ol className="mb-4 list-decimal space-y-1 pl-5 text-sm text-slate-600">
        <li>{t('Download the template and fill one student per row.')}</li>
        <li>{t('admission_no and full_name are required. Dates as YYYY-MM-DD.')}</li>
        <li>{t('Upload the file. Existing admission numbers are skipped.')}</li>
      </ol>
      <button className="btn-secondary mb-4" onClick={() => download('/students/import/template', 'student-import-template.xlsx')}>
        <Download size={16} /> {t('Download template')}
      </button>
      <input type="file" accept=".xlsx" className="input" onChange={(e) => setFile(e.target.files[0])} />
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-secondary" onClick={onClose}>
          {t('cancel')}
        </button>
        <button className="btn-primary" disabled={!file || busy} onClick={submit}>
          {busy ? t('Importing…') : t('Import')}
        </button>
      </div>
    </Modal>
  );
}

export default function Students() {
  const { yearId, year, t } = useApp();
  const { data, loading, reload } = useFetch('/students', { yearId }, { skip: !yearId });
  const [q, setQ] = useState('');
  const [view, setView] = useState(() => localStorage.getItem('students_view') || 'grid');
  const [importOpen, setImportOpen] = useState(false);
  const navigate = useNavigate();

  const list = useMemo(() => {
    const s = (data || []).slice().sort((a, b) => (a.index_no ?? 999) - (b.index_no ?? 999));
    if (!q) return s;
    const x = q.toLowerCase();
    return s.filter((r) => r.full_name.toLowerCase().includes(x) || r.admission_no.toLowerCase().includes(x));
  }, [data, q]);

  const setV = (v) => {
    setView(v);
    localStorage.setItem('students_view', v);
  };

  return (
    <>
      <PageHeader title={t('students')} subtitle={year ? `${t('Grade {g} – {y}', { g: year.grade, y: year.year })} · ${t('{n} students', { n: data?.length ?? 0 })}` : ''} icon={Users}>
        <button className="btn-secondary" onClick={() => setImportOpen(true)}>
          <Upload size={16} /> {t('Import Excel')}
        </button>
        <button className="btn-secondary" onClick={() => download('/reports/students.xlsx', 'students.xlsx', { yearId })}>
          <Download size={16} /> {t('Export')}
        </button>
        <Link to="/students/new" className="btn-primary">
          <UserPlus size={16} /> {t('addStudent')}
        </Link>
      </PageHeader>

      <Card bodyClass="">
        <div className="flex items-center gap-2 border-b border-slate-100 p-4">
          <div className="relative w-full max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder={t('Filter by name or admission no…')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="ml-auto flex rounded-xl bg-slate-100 p-1">
            <button className={`rounded-lg p-1.5 ${view === 'grid' ? 'bg-white shadow-card' : 'text-slate-400'}`} onClick={() => setV('grid')} title={t('Cards')}>
              <LayoutGrid size={16} />
            </button>
            <button className={`rounded-lg p-1.5 ${view === 'list' ? 'bg-white shadow-card' : 'text-slate-400'}`} onClick={() => setV('list')} title={t('Table')}>
              <List size={16} />
            </button>
          </div>
        </div>

        {loading ? (
          <Spinner />
        ) : list.length === 0 ? (
          <Empty text={data?.length ? t('No students match your search') : t('No students in this academic year yet')}>
            {!data?.length && (
              <Link to="/students/new" className="btn-primary mt-2">
                <UserPlus size={16} /> {t('addStudent')}
              </Link>
            )}
          </Empty>
        ) : view === 'grid' ? (
          <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((s) => (
              <Link key={s.id} to={`/students/${s.id}`} className="group flex items-center gap-3 rounded-2xl border border-slate-200 p-4 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
                <Avatar student={s} size={48} />
                <div className="min-w-0">
                  <div className="truncate font-semibold group-hover:text-brand-700">{s.full_name}</div>
                  <div className="text-xs text-slate-500">
                    {t('No.')} {s.index_no ?? '-'} · {t('Adm.')} {s.admission_no}
                  </div>
                  <div className="mt-1">
                    <Badge tone={s.gender === 'Female' ? 'violet' : 'sky'}>{s.gender ? t(s.gender) : '—'}</Badge>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('No')}</th>
                  <th>{t('Student')}</th>
                  <th>{t('Admission No')}</th>
                  <th>{t('Date of birth')}</th>
                  <th>{t('Gender')}</th>
                  <th>{t('Guardian')}</th>
                  <th>{t('Phone')}</th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id} className="cursor-pointer" onClick={() => navigate(`/students/${s.id}`)}>
                    <td>{s.index_no ?? '-'}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar student={s} size={32} />
                        <span className="font-medium">{s.full_name}</span>
                      </div>
                    </td>
                    <td>{s.admission_no}</td>
                    <td>{fmtDate(s.date_of_birth)}</td>
                    <td>{s.gender ? t(s.gender) : '-'}</td>
                    <td>{s.guardian_name || '-'}</td>
                    <td>{s.guardian_phone || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <ImportStudents open={importOpen} onClose={() => setImportOpen(false)} onDone={reload} />
    </>
  );
}
