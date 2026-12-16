import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Save, Download, Upload, FileText } from 'lucide-react';
import api, { download, errMsg, openPdf } from '../api/client';
import { Avatar, Badge, Card, Modal, PageHeader, Spinner } from '../components/ui';
import { useApp } from '../context/AppContext';

const colorFor = (v, pass) => (typeof v !== 'number' ? '' : v >= 75 ? 'text-emerald-600' : v < pass ? 'text-rose-600' : '');

export default function MarksEntry() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useApp();
  const [sheet, setSheet] = useState(null);
  const [values, setValues] = useState({}); // `${studentId}|${subject}` → string
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [subjectsShown, setSubjectsShown] = useState(null);
  const tableRef = useRef();

  const load = async () => {
    const r = await api.get(`/exams/${id}/marks`);
    apply(r.data);
  };
  const apply = (data) => {
    setSheet(data);
    const v = {};
    for (const s of data.students) for (const [sub, val] of Object.entries(s.marks)) v[`${s.id}|${sub}`] = String(val);
    setValues(v);
    setDirty(false);
    setSubjectsShown((cur) => cur || data.subjects.filter((sub) => data.subjectStats.find((x) => x.subject === sub)?.count > 0 || data.subjects.indexOf(sub) < 5));
  };

  useEffect(() => {
    load().catch((e) => toast.error(errMsg(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    const warn = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (!sheet) return <Spinner />;
  const subjects = subjectsShown || sheet.subjects;
  const max = sheet.exam.max_marks;

  const change = (sid, sub, val) => {
    const clean = /^a/i.test(val) ? 'AB' : val.replace(/[^\d.]/g, '');
    setValues((v) => ({ ...v, [`${sid}|${sub}`]: clean }));
    setDirty(true);
  };

  // Arrow keys / Enter move between cells like a spreadsheet
  const onKey = (e, r, c) => {
    const moves = { ArrowDown: [1, 0], Enter: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] };
    const m = moves[e.key];
    if (!m) return;
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.selectionStart !== e.target.selectionEnd) return;
    e.preventDefault();
    const next = tableRef.current.querySelector(`[data-cell="${r + m[0]}-${c + m[1]}"]`);
    next?.focus();
    next?.select();
  };

  const save = async () => {
    const marks = [];
    for (const s of sheet.students)
      for (const sub of subjects) {
        const raw = values[`${s.id}|${sub}`];
        const orig = s.marks[sub];
        if ((raw ?? '') === (orig === undefined ? '' : String(orig))) continue;
        if (raw === 'AB') marks.push({ student_id: s.id, subject: sub, absent: true });
        else marks.push({ student_id: s.id, subject: sub, score: raw === '' || raw === undefined ? null : Number(raw) });
      }
    if (!marks.length) return toast(t('No changes to save'));
    const bad = marks.find((m) => m.score != null && (Number.isNaN(m.score) || m.score > max));
    if (bad) return toast.error(t('Marks must be between 0 and {n}', { n: max }));
    setSaving(true);
    try {
      const r = await api.put(`/exams/${id}/marks`, { marks });
      apply(r.data);
      toast.success(t('{n} mark(s) saved', { n: marks.length }));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const doImport = async () => {
    const fd = new FormData();
    fd.append('file', file);
    try {
      const r = await api.post(`/exams/${id}/import`, fd);
      toast.success(t('{n} marks imported', { n: r.data.saved }) + (r.data.unknown.length ? ` · ${t('unknown admission no')}: ${r.data.unknown.join(', ')}` : ''));
      setImportOpen(false);
      setSubjectsShown(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const rowStats = (s) => {
    const nums = subjects.map((sub) => values[`${s.id}|${sub}`]).filter((v) => v !== undefined && v !== '' && v !== 'AB').map(Number);
    const total = nums.reduce((a, b) => a + b, 0);
    return { total: nums.length ? total : null, avg: nums.length ? (total / nums.length).toFixed(1) : null };
  };

  return (
    <>
      <button className="btn-ghost mb-3" onClick={() => (dirty && !window.confirm(t('You have unsaved marks. Leave anyway?')) ? null : navigate('/exams'))}>
        <ArrowLeft size={16} /> {t('All exams')}
      </button>
      <PageHeader title={sheet.exam.name} subtitle={`${t('Grade {g} – {y}', { g: sheet.exam.grade, y: sheet.exam.year })} · ${t('Term {n}', { n: sheet.exam.term })} · ${t('out of {n}', { n: max })} · ${t('Class average')} ${sheet.classAverage ?? '–'}`}>
        <button className="btn-secondary" onClick={() => download(`/exams/${id}/export`, `results-${sheet.exam.name}.xlsx`)}>
          <Download size={16} /> {t('Excel')}
        </button>
        <button className="btn-secondary" onClick={() => setImportOpen(true)}>
          <Upload size={16} /> {t('Import')}
        </button>
        <button className="btn-secondary" onClick={() => openPdf(`/reports/exam/${id}/pdf`)}>
          <FileText size={16} /> {t('PDF')}
        </button>
        <button className="btn-primary" onClick={save} disabled={saving || !dirty}>
          <Save size={16} /> {saving ? t('Saving…') : dirty ? t('Save marks') : t('Saved')}
        </button>
      </PageHeader>

      <div className="no-print mb-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">{t('Subjects')}:</span>
        {sheet.subjects.map((sub) => (
          <button
            key={sub}
            onClick={() => setSubjectsShown((cur) => (cur.includes(sub) ? cur.filter((x) => x !== sub) : sheet.subjects.filter((x) => cur.includes(x) || x === sub)))}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${subjects.includes(sub) ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-400'}`}
          >
            {t(sub)}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-400">{t('Tip: use arrow keys / Enter to move. Type AB for absent.')}</span>
      </div>

      <Card bodyClass="">
        <div className="table-wrap" ref={tableRef}>
          <table className="tbl">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-slate-50">{t('Student')}</th>
                {subjects.map((s) => (
                  <th key={s} className="text-center">
                    {t(s)}
                  </th>
                ))}
                <th className="text-center">{t('Total')}</th>
                <th className="text-center">{t('Avg')}</th>
                <th className="text-center">{t('Rank')}</th>
              </tr>
            </thead>
            <tbody>
              {sheet.students.map((s, r) => {
                const st = rowStats(s);
                return (
                  <tr key={s.id}>
                    <td className="sticky left-0 z-10 bg-white">
                      <div className="flex items-center gap-2">
                        <span className="w-6 text-xs text-slate-400">{s.index_no}</span>
                        <Avatar student={s} size={28} />
                        <span className="whitespace-nowrap font-medium">{s.full_name}</span>
                      </div>
                    </td>
                    {subjects.map((sub, c) => {
                      const v = values[`${s.id}|${sub}`] ?? '';
                      const num = v !== '' && v !== 'AB' ? Number(v) : null;
                      return (
                        <td key={sub} className="px-2 text-center">
                          <input
                            data-cell={`${r}-${c}`}
                            className={`mark-input font-semibold ${num !== null && num > max ? 'border-rose-400 bg-rose-50' : ''} ${colorFor(num, 40)}`}
                            value={v}
                            inputMode="decimal"
                            onChange={(e) => change(s.id, sub, e.target.value)}
                            onKeyDown={(e) => onKey(e, r, c)}
                            onFocus={(e) => e.target.select()}
                          />
                        </td>
                      );
                    })}
                    <td className="text-center font-bold">{st.total ?? '-'}</td>
                    <td className="text-center">{st.avg ?? '-'}</td>
                    <td className="text-center">{s.rank ? <Badge tone={s.rank <= 3 ? 'amber' : 'slate'}>{s.rank}</Badge> : '-'}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-500">
                <td className="sticky left-0 bg-slate-50 px-4 py-3">{t('Subject average / highest')}</td>
                {subjects.map((sub) => {
                  const x = sheet.subjectStats.find((y) => y.subject === sub);
                  return (
                    <td key={sub} className="px-2 py-3 text-center">
                      {x?.average ?? '-'} / {x?.highest ?? '-'}
                    </td>
                  );
                })}
                <td colSpan={3} />
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title={t('Import marks from Excel')}>
        <p className="mb-4 text-sm text-slate-600">
          {t("Click Excel to download this exam's sheet, fill in the marks (keep the Admission No column and subject headings), then upload it here. Type AB for absent.")}
        </p>
        <input type="file" accept=".xlsx" className="input" onChange={(e) => setFile(e.target.files[0])} />
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-secondary" onClick={() => setImportOpen(false)}>
            {t('cancel')}
          </button>
          <button className="btn-primary" disabled={!file} onClick={doImport}>
            {t('Import')}
          </button>
        </div>
      </Modal>
    </>
  );
}
