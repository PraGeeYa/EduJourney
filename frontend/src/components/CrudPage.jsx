import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import api, { errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import useFetch, { today } from '../utils/useFetch';
import { Card, Empty, Field, Modal, PageHeader, Spinner } from './ui';

// Student dropdown for the selected academic year
export function StudentSelect({ value, onChange, required, allowAll = false, className = '' }) {
  const { yearId, t } = useApp();
  const { data } = useFetch('/students', { yearId }, { skip: !yearId });
  return (
    <select className={`input ${className}`} value={value || ''} onChange={(e) => onChange(e.target.value || '')} required={required}>
      <option value="">{allowAll ? t('All students') : t('Select a student…')}</option>
      {(data || [])
        .slice()
        .sort((a, b) => (a.index_no ?? 999) - (b.index_no ?? 999))
        .map((s) => (
          <option key={s.id} value={s.id}>
            {s.index_no ? `${s.index_no}. ` : ''}
            {s.full_name}
          </option>
        ))}
    </select>
  );
}

function FieldInput({ f, value, onChange }) {
  const { t } = useApp();
  if (f.type === 'student') return <StudentSelect value={value} onChange={onChange} required={f.required} />;
  if (f.type === 'textarea') return <textarea className="input min-h-[90px]" value={value ?? ''} onChange={(e) => onChange(e.target.value)} required={f.required} />;
  if (f.type === 'select')
    return (
      <select className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} required={f.required}>
        <option value="">{t('Select…')}</option>
        {f.options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)).map((o) => (
          <option key={o.value} value={o.value}>
            {t(o.label)}
          </option>
        ))}
      </select>
    );
  return (
    <input
      className="input"
      type={f.type || 'text'}
      value={value ?? ''}
      min={f.min}
      max={f.max}
      onChange={(e) => onChange(f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
      required={f.required}
    />
  );
}

/**
 * Generic list + add/edit/delete page.
 * props: title, subtitle, icon, endpoint, columns, fields, defaults, studentId (fix to one student), embedded, filters
 */
export default function CrudPage({ title, subtitle, icon, endpoint, columns, fields, defaults = {}, studentId, embedded = false, filters = [], searchable = true, extraParams = {} }) {
  const { yearId, t } = useApp();
  const [filterValues, setFilterValues] = useState({});
  const [search, setSearch] = useState('');
  const params = { ...(studentId ? { studentId } : { yearId }), ...filterValues, ...extraParams };
  const { data, loading, reload } = useFetch(endpoint, params, { skip: !studentId && !yearId });
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const visibleFields = fields.filter((f) => !(studentId && f.type === 'student'));

  const rows = useMemo(() => {
    if (!data) return [];
    if (!search) return data;
    const q = search.toLowerCase();
    return data.filter((r) => Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q)));
  }, [data, search]);

  const openNew = () => {
    const init = { ...defaults };
    for (const f of fields) if (f.type === 'date' && f.defaultToday) init[f.name] = today();
    if (studentId) init.student_id = studentId;
    setEditing(init);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...editing };
      if (studentId) body.student_id = studentId;
      if (!body.id && yearId && !body.academic_year_id) body.academic_year_id = yearId;
      if (body.id) await api.put(`${endpoint}/${body.id}`, body);
      else await api.post(endpoint, body);
      toast.success(t('Saved'));
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(t('Delete this record? This cannot be undone.'))) return;
    try {
      await api.delete(`${endpoint}/${row.id}`);
      toast.success(t('Deleted'));
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const addButton = (
    <button className="btn-primary" onClick={openNew}>
      <Plus size={16} /> {t('add')}
    </button>
  );

  const table = (
    <>
      {(searchable || filters.length > 0 || embedded) && (
        <div className="no-print flex flex-wrap items-center gap-2 border-b border-slate-100 p-4">
          {searchable && (
            <div className="relative w-full max-w-xs">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" placeholder={t('search') + '…'} value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          )}
          {filters.map((f) => (
            <select key={f.name} className="input w-auto" value={filterValues[f.name] || ''} onChange={(e) => setFilterValues((v) => ({ ...v, [f.name]: e.target.value }))}>
              <option value="">{t('{label}: all', { label: t(f.label) })}</option>
              {f.options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)).map((o) => (
                <option key={o.value} value={o.value}>
                  {t(o.label)}
                </option>
              ))}
            </select>
          ))}
          {embedded && <div className="ml-auto">{addButton}</div>}
        </div>
      )}
      {loading ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty text={t('noData')} />
      ) : (
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                {columns.filter((c) => !(studentId && c.studentCol)).map((c) => (
                  <th key={c.key}>{t(c.label)}</th>
                ))}
                <th className="no-print w-24 text-right">{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {columns.filter((c) => !(studentId && c.studentCol)).map((c) => (
                    <td key={c.key} className={c.className}>
                      {c.render ? c.render(r) : r[c.key] ?? '-'}
                    </td>
                  ))}
                  <td className="no-print whitespace-nowrap text-right">
                    <button className="btn-ghost" onClick={() => setEditing({ ...r })} title={t('edit')}>
                      <Pencil size={15} />
                    </button>
                    <button className="btn-ghost hover:text-rose-600" onClick={() => remove(r)} title={t('delete')}>
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  return (
    <>
      {!embedded && (
        <PageHeader title={t(title)} subtitle={t(subtitle)} icon={icon}>
          {addButton}
        </PageHeader>
      )}
      {embedded ? table : <Card bodyClass="">{table}</Card>}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? `${t('Edit')} – ${t(title)}` : `${t('Add')} – ${t(title)}`} wide={visibleFields.length > 5}>
        {editing && (
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            {visibleFields.map((f) => (
              <Field key={f.name} label={t(f.label) + (f.required ? ' *' : '')} className={f.full || f.type === 'textarea' || f.type === 'student' ? 'sm:col-span-2' : ''}>
                <FieldInput f={f} value={editing[f.name]} onChange={(v) => setEditing((d) => ({ ...d, [f.name]: v }))} />
              </Field>
            ))}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>
                {t('cancel')}
              </button>
              <button className="btn-primary" disabled={saving}>
                {saving ? t('Saving…') : t('save')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
