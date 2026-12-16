import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { NotebookText, Save, Plus, X, ImagePlus, Trash2, Eye, EyeOff } from 'lucide-react';
import api, { errMsg, fileUrl } from '../api/client';
import { useApp } from '../context/AppContext';
import { today } from '../utils/useFetch';
import { Card, PageHeader, Spinner } from '../components/ui';
import { L, LETTERS, PlanSheet } from '../components/LessonPlanSheet';

const EMPTY = {
  date: '',
  subject: '',
  duration: 60,
  unit: '',
  competency: '',
  learning_outcome: '',
  resources: '',
  methods: '',
  intro_activities: ['', '', ''],
  practice_activities: ['', '', ''],
  assessment_activity: '',
  remedial_activities: ['', '', ''],
  feed_forward: '',
  consolidation_activity: '',
  annex: '',
  principal_remarks: '',
  status: 'completed',
};

function F({ no, label, hint, children }) {
  const { t, lang } = useApp();
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline gap-2 font-sinhala text-sm font-semibold text-slate-700">
        {no && <span className="text-brand-600">{no}.</span>}
        {label}
        {hint && lang !== 'si' && <span className="font-sans text-xs font-normal text-slate-400">{t(hint)}</span>}
      </span>
      {children}
    </label>
  );
}

const Text = ({ value, onChange, rows = 2, ...p }) => (
  <textarea className="input font-sinhala leading-relaxed" rows={rows} value={value || ''} onChange={(e) => onChange(e.target.value)} {...p} />
);

function ActivityList({ label, hint, items, onChange }) {
  const { t, lang } = useApp();
  const list = items?.length ? items : [''];
  const set = (i, v) => onChange(list.map((x, j) => (j === i ? v : x)));
  return (
    <div>
      <div className="mb-2 flex items-baseline gap-2 font-sinhala text-sm font-semibold text-slate-700">
        • {label} {lang !== 'si' && <span className="font-sans text-xs font-normal text-slate-400">{hint}</span>}
      </div>
      <div className="space-y-2 pl-3">
        {list.map((v, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="w-5 pt-2 text-sm font-semibold text-slate-500">{LETTERS[i]}.</span>
            <Text value={v} onChange={(x) => set(i, x)} rows={1} />
            <button type="button" className="btn-ghost mt-1 px-1.5" onClick={() => onChange(list.filter((_, j) => j !== i))} disabled={list.length === 1} title={t('Remove')}>
              <X size={15} />
            </button>
          </div>
        ))}
        {list.length < 8 && (
          <button type="button" className="btn-ghost ml-6 text-xs text-brand-600" onClick={() => onChange([...list, ''])}>
            <Plus size={14} /> {t('add')} {LETTERS[list.length]}
          </button>
        )}
      </div>
    </div>
  );
}

export default function LessonPlanForm() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const copyId = params.get('copy');
  const navigate = useNavigate();
  const { yearId, settings, t, lang } = useApp();
  const [plan, setPlan] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(() => localStorage.getItem('lp_preview') !== 'off');
  const [annexFile, setAnnexFile] = useState(null);

  useEffect(() => {
    api.get('/lesson-plans/meta/subjects').then((r) => setSubjects(r.data)).catch(() => {});
    const src = id || copyId;
    if (!src) return setPlan({ ...EMPTY, date: today() });
    api
      .get(`/lesson-plans/${src}`)
      .then((r) => {
        if (id) return setPlan({ ...EMPTY, ...r.data });
        // Copy of an earlier plan: new date, no picture
        // eslint-disable-next-line no-unused-vars
        const { id: _i, annex_image, created_at, updated_at, academic_year_id, principal_remarks, ...rest } = r.data;
        setPlan({ ...EMPTY, ...rest, date: today() });
      })
      .catch((e) => toast.error(errMsg(e)));
  }, [id, copyId]);

  if (!plan) return <Spinner />;
  const set = (k) => (v) => setPlan((p) => ({ ...p, [k]: v }));
  const subjectOptions = [...new Set(['මව්බස', 'ගණිතය', 'පරිසරය', 'ඉංග්‍රීසි', 'ආගම', ...(settings?.subjects || []), ...subjects])];

  const save = async (e) => {
    e.preventDefault();
    if (!plan.date || !plan.subject) return toast.error(t('Date and subject are required'));
    setSaving(true);
    try {
      const body = {
        ...plan,
        intro_activities: plan.intro_activities.filter((x) => x.trim()),
        practice_activities: plan.practice_activities.filter((x) => x.trim()),
        remedial_activities: plan.remedial_activities.filter((x) => x.trim()),
      };
      const r = id ? await api.put(`/lesson-plans/${id}`, body) : await api.post('/lesson-plans', { ...body, academic_year_id: yearId });
      if (annexFile) {
        const fd = new FormData();
        fd.append('file', annexFile);
        await api.post(`/lesson-plans/${r.data.id}/annex`, fd);
      }
      toast.success(t('Lesson plan saved'));
      navigate(`/lesson-plans/${r.data.id}`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const removeAnnexImage = async () => {
    await api.delete(`/lesson-plans/${id}/annex`);
    setPlan((p) => ({ ...p, annex_image: null }));
  };

  const togglePreview = () => {
    localStorage.setItem('lp_preview', preview ? 'off' : 'on');
    setPreview(!preview);
  };

  const previewPlan = { ...plan, annex_image: annexFile ? null : plan.annex_image };

  return (
    <form onSubmit={save}>
      <PageHeader title={id ? t('Edit lesson plan') : t('New lesson plan')} subtitle={L.title} icon={NotebookText}>
        <button type="button" className="btn-secondary hidden xl:inline-flex" onClick={togglePreview}>
          {preview ? <EyeOff size={16} /> : <Eye size={16} />} {preview ? t('Hide preview') : t('Show preview')}
        </button>
        <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
          {t('cancel')}
        </button>
        <button className="btn-primary" disabled={saving}>
          <Save size={16} /> {saving ? t('Saving…') : t('save')}
        </button>
      </PageHeader>

      <div className={`grid gap-6 ${preview ? 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]' : ''}`}>
        <div className="space-y-6">
          <Card title={t('Lesson details')}>
            <div className="grid gap-4 sm:grid-cols-3">
              <F no={1} label={L.date} hint="Date">
                <input type="date" className="input" value={plan.date} onChange={(e) => set('date')(e.target.value)} required />
              </F>
              <F no={2} label={L.subject} hint="Subject">
                <input className="input font-sinhala" list="lp-subjects" value={plan.subject} onChange={(e) => set('subject')(e.target.value)} required />
                <datalist id="lp-subjects">
                  {subjectOptions.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </F>
              <F no={3} label={L.duration} hint="Minutes">
                <input type="number" min="1" max="600" className="input" value={plan.duration} onChange={(e) => set('duration')(Number(e.target.value))} />
              </F>
            </div>
            <div className="mt-4 space-y-4">
              <F no={4} label={L.unit} hint="Subject area / unit">
                <Text value={plan.unit} onChange={set('unit')} rows={1} />
              </F>
              <F no={5} label={L.competency} hint="Competency">
                <Text value={plan.competency} onChange={set('competency')} />
              </F>
              <F no={6} label={L.learning_outcome} hint="Learning outcome">
                <Text value={plan.learning_outcome} onChange={set('learning_outcome')} />
              </F>
              <F no={7} label={L.resources} hint="Learning resources">
                <Text value={plan.resources} onChange={set('resources')} />
              </F>
              <F no={8} label={L.methods} hint="Methods">
                <Text value={plan.methods} onChange={set('methods')} rows={1} />
              </F>
            </div>
          </Card>

          <Card title={<span className="font-sinhala">9. {L.strategies}</span>}>
            <div className="space-y-6">
              <ActivityList label={L.intro_activities} hint="Introduction" items={plan.intro_activities} onChange={set('intro_activities')} />
              <ActivityList label={L.practice_activities} hint="Practice" items={plan.practice_activities} onChange={set('practice_activities')} />
              <F label={`• ${L.assessment_activity}`} hint="Assessment">
                <Text value={plan.assessment_activity} onChange={set('assessment_activity')} />
              </F>
              <ActivityList label={L.remedial_activities} hint="Remedial" items={plan.remedial_activities} onChange={set('remedial_activities')} />
              <F label={`• ${L.feed_forward}`} hint="Feed forward">
                <Text value={plan.feed_forward} onChange={set('feed_forward')} />
              </F>
              <F label={`• ${L.consolidation_activity}`} hint="Consolidation">
                <Text value={plan.consolidation_activity} onChange={set('consolidation_activity')} />
              </F>
            </div>
          </Card>

          <Card title={<span className="font-sinhala">✲ {L.annex} {lang !== 'si' && <span className="font-sans text-xs font-normal text-slate-400">Annex</span>}</span>}>
            <Text value={plan.annex} onChange={set('annex')} rows={4} placeholder={`${lang === 'si' ? 'උදා:' : 'e.g.'} (13) පාඩම – සිංහල කියවීම් පොත ...`} />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="btn-secondary cursor-pointer">
                <ImagePlus size={16} /> {plan.annex_image || annexFile ? t('Change picture') : t('Add picture / worksheet')}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setAnnexFile(e.target.files[0])} />
              </label>
              {annexFile && <span className="text-sm text-slate-500">{annexFile.name}</span>}
              {plan.annex_image && !annexFile && (
                <>
                  <img src={fileUrl(plan.annex_image)} alt="" className="h-16 rounded-lg border object-cover" />
                  <button type="button" className="btn-ghost text-rose-600" onClick={removeAnnexImage}>
                    <Trash2 size={15} /> {t('Remove')}
                  </button>
                </>
              )}
            </div>
          </Card>

          <Card title={t("Principal's remarks & status")}>
            <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
              <F label={L.remarks} hint="Remarks (optional)">
                <Text value={plan.principal_remarks} onChange={set('principal_remarks')} rows={1} placeholder={`${lang === 'si' ? 'උදා:' : 'e.g.'} බොහොම හොඳයි!`} />
              </F>
              <F label={t('Status')}>
                <select className="input" value={plan.status} onChange={(e) => set('status')(e.target.value)}>
                  <option value="completed">{t('Completed')}</option>
                  <option value="draft">{t('Draft')}</option>
                </select>
              </F>
            </div>
          </Card>
        </div>

        {preview && (
          <div className="hidden xl:block">
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl bg-slate-200/60 p-4">
              <div className="origin-top scale-[.82]">
                <PlanSheet plan={previewPlan} />
              </div>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
