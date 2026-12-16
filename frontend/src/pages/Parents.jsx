import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Contact, Phone, Mail, Search, Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../context/AppContext';
import useFetch from '../utils/useFetch';
import CrudPage from '../components/CrudPage';
import { Avatar, Card, Empty, PageHeader, Spinner, Tabs } from '../components/ui';
import { MEETING_CFG } from './RecordPages';

function Contacts() {
  const { yearId, t } = useApp();
  const { data, loading } = useFetch('/students', { yearId }, { skip: !yearId });
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = (data || []).slice().sort((a, b) => (a.index_no ?? 999) - (b.index_no ?? 999));
    const x = q.toLowerCase();
    return x ? s.filter((r) => [r.full_name, r.guardian_name, r.guardian_phone].some((v) => (v || '').toLowerCase().includes(x))) : s;
  }, [data, q]);

  const copyPhones = () => {
    const phones = list.map((s) => s.guardian_phone).filter(Boolean).join(', ');
    navigator.clipboard.writeText(phones);
    toast.success(t('Phone numbers copied'));
  };

  if (loading) return <Spinner />;
  return (
    <Card bodyClass="">
      <div className="flex items-center gap-2 border-b border-slate-100 p-4">
        <div className="relative w-full max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder={t('Search student, guardian or phone…')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="btn-secondary ml-auto" onClick={copyPhones}>
          <Copy size={16} /> {t('Copy all phone numbers')}
        </button>
      </div>
      {!list.length ? (
        <Empty text={t('No students')} />
      ) : (
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('Student')}</th>
                <th>{t('Guardian')}</th>
                <th>{t('Phone')}</th>
                <th>{t('email')}</th>
                <th>{t('Emergency')}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link to={`/students/${s.id}`} className="flex items-center gap-2 font-medium hover:text-brand-700">
                      <Avatar student={s} size={28} /> {s.full_name}
                    </Link>
                  </td>
                  <td>
                    {s.guardian_name || '-'}
                    {s.guardian_relation && <span className="text-xs text-slate-400"> ({t(s.guardian_relation)})</span>}
                  </td>
                  <td>
                    {s.guardian_phone ? (
                      <a href={`tel:${s.guardian_phone}`} className="flex items-center gap-1 text-brand-600 hover:underline">
                        <Phone size={13} /> {s.guardian_phone}
                      </a>
                    ) : (
                      <Link to={`/students/${s.id}/edit`} className="text-xs text-amber-600 hover:underline">
                        {t('Add phone')}
                      </Link>
                    )}
                    {s.guardian_phone2 && <div className="text-xs text-slate-500">{s.guardian_phone2}</div>}
                  </td>
                  <td>
                    {s.guardian_email ? (
                      <a href={`mailto:${s.guardian_email}`} className="flex items-center gap-1 hover:text-brand-600">
                        <Mail size={13} /> {s.guardian_email}
                      </a>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="text-xs">{s.emergency_contact || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function Parents() {
  const { t } = useApp();
  const [tab, setTab] = useState('contacts');
  return (
    <>
      <PageHeader title={t('parents')} subtitle={t('Guardian contacts and parent meeting records')} icon={Contact} />
      <Tabs tabs={[{ value: 'contacts', label: t('Guardian contacts') }, { value: 'meetings', label: t('Parent meetings') }]} value={tab} onChange={setTab} />
      {tab === 'contacts' ? (
        <Contacts />
      ) : (
        <div className="card">
          <CrudPage {...MEETING_CFG} embedded />
        </div>
      )}
    </>
  );
}
