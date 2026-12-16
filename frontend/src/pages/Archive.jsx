import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Archive, RotateCcw, Trash2 } from 'lucide-react';
import api, { errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import useFetch from '../utils/useFetch';
import { Avatar, Card, Empty, PageHeader, Spinner } from '../components/ui';

export default function ArchivePage() {
  const { yearId, t } = useApp();
  const { data, loading, reload } = useFetch('/students', { status: 'archived' });

  const restore = async (s) => {
    try {
      await api.post(`/students/${s.id}/restore`, {}, { params: { yearId } });
      toast.success(t('{name} restored to the selected year', { name: s.full_name }));
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const remove = async (s) => {
    if (!window.confirm(t('Permanently delete {name} and ALL their records (marks, attendance, notes, files)? This cannot be undone.', { name: s.full_name }))) return;
    try {
      await api.delete(`/students/${s.id}`);
      toast.success(t('Deleted permanently'));
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader title={t('archive')} subtitle={t('Previous students and batches – all records are kept')} icon={Archive} />
      <Card bodyClass="">
        {loading ? (
          <Spinner />
        ) : !data?.length ? (
          <Empty text={t('No archived students')} />
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('Student')}</th>
                  <th>{t('Admission No')}</th>
                  <th>{t('Grades')}</th>
                  <th>{t('Reason')}</th>
                  <th className="text-right">{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {data.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link to={`/students/${s.id}`} className="flex items-center gap-2 font-medium hover:text-brand-700">
                        <Avatar student={s} size={30} /> {s.full_name}
                      </Link>
                    </td>
                    <td>{s.admission_no}</td>
                    <td className="text-xs text-slate-500">{s.history ? s.history.replace(/Grade (\d+) \((\d+)\)/g, (m, g, y) => t('Grade {g} – {y}', { g, y })) : '-'}</td>
                    <td className="text-sm">{s.archived_reason ? t(s.archived_reason) : '-'}</td>
                    <td className="whitespace-nowrap text-right">
                      <button className="btn-secondary px-3 py-1" onClick={() => restore(s)}>
                        <RotateCcw size={14} /> {t('Restore')}
                      </button>
                      <button className="btn-ghost hover:text-rose-600" onClick={() => remove(s)} title={t('Delete permanently')}>
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
