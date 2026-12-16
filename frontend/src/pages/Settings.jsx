import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Settings as SettingsIcon, Save, X, Plus, Lock, School, Languages, User } from 'lucide-react';
import api, { errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Card, Field, PageHeader, Spinner } from '../components/ui';

function ListEditor({ value, onChange, placeholder }) {
  const { t } = useApp();
  const [txt, setTxt] = useState('');
  const add = () => {
    const v = txt.trim();
    if (v && !value.includes(v)) onChange([...value, v]);
    setTxt('');
  };
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-2">
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700">
            {t(v)}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} className="hover:text-rose-600">
              <X size={14} />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input className="input" value={txt} placeholder={placeholder} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} />
        <button type="button" className="btn-secondary" onClick={add}>
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { settings, setSettings, lang, setLang, t } = useApp();
  const { teacher, setTeacher } = useAuth();
  const [form, setForm] = useState(null);
  const [profile, setProfile] = useState({ full_name: '', email: '' });
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm: '' });

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);
  useEffect(() => {
    if (teacher) setProfile({ full_name: teacher.full_name, email: teacher.email });
  }, [teacher]);

  if (!form) return <Spinner />;

  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      const r = await api.put('/settings', form);
      setSettings(r.data);
      toast.success(t('Settings saved'));
    } catch (err) {
      toast.error(errMsg(err));
    }
  };
  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const r = await api.put('/auth/profile', profile);
      setTeacher(r.data);
      toast.success(t('Profile updated'));
    } catch (err) {
      toast.error(errMsg(err));
    }
  };
  const changePw = async (e) => {
    e.preventDefault();
    if (pw.new_password !== pw.confirm) return toast.error(t('Passwords do not match'));
    try {
      await api.put('/auth/password', pw);
      setPw({ current_password: '', new_password: '', confirm: '' });
      toast.success(t('Password changed'));
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <>
      <PageHeader title={t('settings')} subtitle={t('Configure EduJourney for your classroom')} icon={SettingsIcon} />
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveSettings} className="space-y-6 lg:row-span-3">
          <Card title={<span className="flex items-center gap-2"><School size={16} /> {t('School')}</span>}>
            <div className="space-y-4">
              <Field label={t('School name')}>
                <input className="input" value={form.school_name || ''} onChange={(e) => setForm({ ...form, school_name: e.target.value })} />
              </Field>
              <Field label={t('School address (shown on reports)')}>
                <input className="input" value={form.school_address || ''} onChange={(e) => setForm({ ...form, school_address: e.target.value })} />
              </Field>
              <Field label={t('Teacher name (shown on reports)')}>
                <input className="input" value={form.teacher_name || ''} onChange={(e) => setForm({ ...form, teacher_name: e.target.value })} />
              </Field>
            </div>
          </Card>
          <Card title={t('Subjects')}>
            <ListEditor value={form.subjects || []} onChange={(v) => setForm({ ...form, subjects: v })} placeholder={t('Add a subject…')} />
          </Card>
          <Card title={t('Skills assessed')}>
            <ListEditor value={form.skills || []} onChange={(v) => setForm({ ...form, skills: v })} placeholder={t('Add a skill…')} />
          </Card>
          <Card title={t('Performance rules')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('Pass mark')}>
                <input className="input" type="number" value={form.pass_mark} onChange={(e) => setForm({ ...form, pass_mark: Number(e.target.value) })} />
              </Field>
              <Field label={t('Needs support if average below')}>
                <input className="input" type="number" value={form.support_threshold} onChange={(e) => setForm({ ...form, support_threshold: Number(e.target.value) })} />
              </Field>
            </div>
          </Card>
          <button className="btn-primary w-full">
            <Save size={16} /> {t('Save settings')}
          </button>
        </form>

        <Card title={<span className="flex items-center gap-2"><Languages size={16} /> {t('Language')}</span>}>
          <div className="grid grid-cols-2 gap-3">
            {[
              { v: 'en', l: 'English' },
              { v: 'si', l: 'සිංහල' },
            ].map((o) => (
              <button key={o.v} onClick={() => setLang(o.v)} className={`rounded-xl border-2 p-4 text-lg font-bold ${lang === o.v ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-500'}`}>
                {o.l}
              </button>
            ))}
          </div>
        </Card>

        <Card title={<span className="flex items-center gap-2"><User size={16} /> {t('Your profile')}</span>}>
          <form onSubmit={saveProfile} className="space-y-4">
            <Field label={t('Full name')}>
              <input className="input" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
            </Field>
            <Field label={t('Login email')}>
              <input className="input" type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
            </Field>
            <button className="btn-secondary">{t('Update profile')}</button>
          </form>
        </Card>

        <Card title={<span className="flex items-center gap-2"><Lock size={16} /> {t('Change password')}</span>}>
          <form onSubmit={changePw} className="space-y-4">
            <input className="input" type="password" placeholder={t('Current password')} value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} required />
            <input className="input" type="password" placeholder={t('New password (min 8, letters + numbers)')} value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} required />
            <input className="input" type="password" placeholder={t('Confirm new password')} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
            <button className="btn-secondary">{t('Change password')}</button>
          </form>
        </Card>
      </div>
    </>
  );
}
