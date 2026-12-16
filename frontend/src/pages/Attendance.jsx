import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarCheck, CheckCheck, Save, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import api, { download, errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import useFetch, { today, fmtDate, fmtDayLong } from '../utils/useFetch';
import { Avatar, Badge, Card, Empty, PageHeader, Spinner, StatCard, Tabs } from '../components/ui';

const STATUSES = [
  { value: 'present', label: 'P', name: 'Present', on: 'bg-emerald-500 text-white border-emerald-500' },
  { value: 'absent', label: 'A', name: 'Absent', on: 'bg-rose-500 text-white border-rose-500' },
  { value: 'late', label: 'L', name: 'Late', on: 'bg-amber-400 text-white border-amber-400' },
  { value: 'excused', label: 'E', name: 'Excused', on: 'bg-sky-500 text-white border-sky-500' },
];

const shift = (d, n) => {
  const x = new Date(d + 'T00:00:00');
  x.setDate(x.getDate() + n);
  return x.toLocaleDateString('en-CA');
};

function DailyRegister() {
  const { yearId, t } = useApp();
  const [date, setDate] = useState(today());
  const [rows, setRows] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [marked, setMarked] = useState(false);

  useEffect(() => {
    if (!yearId) return;
    setRows(null);
    api
      .get('/attendance', { params: { yearId, date } })
      .then((r) => {
        setRows(r.data.students);
        setMarked(r.data.marked);
        setDirty(false);
      })
      .catch((e) => toast.error(errMsg(e)));
  }, [yearId, date]);

  const set = (id, status) => {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, status: r.status === status ? null : status } : r)));
    setDirty(true);
  };
  const allPresent = () => {
    setRows((rs) => rs.map((r) => ({ ...r, status: r.status || 'present' })));
    setDirty(true);
  };
  const save = async () => {
    setSaving(true);
    try {
      await api.put('/attendance', { date, records: rows.map((r) => ({ student_id: r.id, status: r.status, note: r.note })) }, { params: { yearId } });
      toast.success(t('Attendance saved'));
      setDirty(false);
      setMarked(true);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const count = (s) => rows?.filter((r) => r.status === s).length || 0;
  const weekend = [0, 6].includes(new Date(date + 'T00:00:00').getDay());

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className="btn-secondary px-2" onClick={() => setDate(shift(date, -1))}>
          <ChevronLeft size={16} />
        </button>
        <input type="date" className="input w-auto" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
        <button className="btn-secondary px-2" onClick={() => setDate(shift(date, 1))} disabled={date >= today()}>
          <ChevronRight size={16} />
        </button>
        <span className="text-sm font-semibold text-slate-600">{fmtDayLong(date)}</span>
        {marked && !dirty && <Badge tone="green">{t('Saved')}</Badge>}
        {weekend && <Badge tone="amber">{t('Weekend')}</Badge>}
        <div className="ml-auto flex gap-2">
          <button className="btn-secondary" onClick={allPresent}>
            <CheckCheck size={16} /> {t('Mark rest present')}
          </button>
          <button className="btn-primary" onClick={save} disabled={saving || !dirty}>
            <Save size={16} /> {saving ? t('Saving…') : t('save')}
          </button>
        </div>
      </div>

      {rows && (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATUSES.map((s) => (
            <div key={s.value} className="card flex items-center justify-between px-4 py-3">
              <span className="text-sm text-slate-500">{t(s.name)}</span>
              <span className="text-xl font-bold">{count(s.value)}</span>
            </div>
          ))}
        </div>
      )}

      <Card bodyClass="">
        {!rows ? (
          <Spinner />
        ) : !rows.length ? (
          <Empty text={t('No students in this year')} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                <span className="w-6 text-xs text-slate-400">{r.index_no}</span>
                <Avatar student={r} size={34} />
                <span className="min-w-[160px] flex-1 font-medium">{r.full_name}</span>
                <div className="flex gap-1.5">
                  {STATUSES.map((s) => (
                    <button
                      key={s.value}
                      onClick={() => set(r.id, s.value)}
                      title={t(s.name)}
                      className={`h-9 w-9 rounded-xl border text-sm font-bold transition ${r.status === s.value ? s.on : 'border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-600'}`}
                    >
                      {t(s.label)}
                    </button>
                  ))}
                </div>
                <input
                  className="input w-40 py-1.5 text-xs"
                  placeholder={t('Note')}
                  value={r.note || ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, note: v } : x)));
                    setDirty(true);
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function Summary() {
  const { yearId, t } = useApp();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [whole, setWhole] = useState(false);
  const { data, loading } = useFetch('/attendance/summary', whole ? { yearId } : { yearId, month }, { skip: !yearId });

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input type="month" className="input w-auto" value={month} disabled={whole} onChange={(e) => setMonth(e.target.value)} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={whole} onChange={(e) => setWhole(e.target.checked)} /> {t('Whole year')}
        </label>
        <button className="btn-secondary ml-auto" onClick={() => download('/reports/attendance.xlsx', `attendance-${month}.xlsx`, { yearId, month })}>
          <Download size={16} /> {t('Monthly register (Excel)')}
        </button>
      </div>
      {loading || !data ? (
        <Spinner />
      ) : (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-3">
            <StatCard label={t('School days recorded')} value={data.schoolDays} icon={CalendarCheck} />
            <StatCard
              label={t('Average attendance')}
              value={(() => {
                const v = data.students.filter((s) => s.percentage != null);
                return v.length ? Math.round(v.reduce((a, b) => a + b.percentage, 0) / v.length) + '%' : '–';
              })()}
              icon={CheckCheck}
              tone="green"
            />
            <StatCard label={t('Below 80%')} value={data.students.filter((s) => s.percentage != null && s.percentage < 80).length} icon={CalendarCheck} tone="red" />
          </div>
          <Card bodyClass="">
            <div className="table-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{t('No')}</th>
                    <th>{t('Student')}</th>
                    <th className="text-center">{t('Present')}</th>
                    <th className="text-center">{t('Late')}</th>
                    <th className="text-center">{t('Absent')}</th>
                    <th className="text-center">{t('Excused')}</th>
                    <th>{t('attendance')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.students.map((s) => (
                    <tr key={s.id}>
                      <td>{s.index_no}</td>
                      <td className="font-medium">{s.full_name}</td>
                      <td className="text-center">{s.present}</td>
                      <td className="text-center">{s.late}</td>
                      <td className="text-center">{s.absent}</td>
                      <td className="text-center">{s.excused}</td>
                      <td className="w-56">
                        {s.percentage == null ? (
                          '-'
                        ) : (
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div className={`h-full ${s.percentage < 80 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${s.percentage}%` }} />
                            </div>
                            <span className="w-10 text-right text-xs font-semibold">{s.percentage}%</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}

export default function Attendance() {
  const [tab, setTab] = useState('daily');
  const { year, t } = useApp();
  return (
    <>
      <PageHeader title={t('attendance')} subtitle={year ? `${t('Grade {g} – {y}', { g: year.grade, y: year.year })} · ${fmtDate(today())}` : ''} icon={CalendarCheck} />
      <Tabs tabs={[{ value: 'daily', label: t('Daily register') }, { value: 'summary', label: t('Summary & reports') }]} value={tab} onChange={setTab} />
      {tab === 'daily' ? <DailyRegister /> : <Summary />}
    </>
  );
}
