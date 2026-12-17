import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import { AuthShell } from './Login';
import { useLang } from '../context/LangContext';

export default function ForgotPassword() {
  const [form, setForm] = useState({ email: '', recovery_key: '', new_password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { t } = useLang();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.new_password !== form.confirm) return toast.error(t('Passwords do not match'));
    setBusy(true);
    try {
      const r = await api.post('/auth/recover', form);
      toast.success(t(r.data.message));
      navigate('/login');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <h2 className="text-2xl font-bold">{t('Reset your password')}</h2>
      <p className="mb-6 mt-1 text-sm text-ink/55">
        {t('Enter your email and the recovery key (ADMIN_SECRET_KEY in the backend .env file).')}
      </p>
      <form onSubmit={submit} className="space-y-4">
        <input className="input" type="email" placeholder={t('email')} value={form.email} onChange={set('email')} required />
        <input className="input" type="password" placeholder={t('Recovery key')} value={form.recovery_key} onChange={set('recovery_key')} required />
        <input className="input" type="password" placeholder={t('New password (min 8, letters + numbers)')} value={form.new_password} onChange={set('new_password')} required />
        <input className="input" type="password" placeholder={t('Confirm new password')} value={form.confirm} onChange={set('confirm')} required />
        <button className="btn-liquid w-full justify-center" disabled={busy}>
          {busy ? t('Saving…') : t('Set new password')}
        </button>
        <div className="text-center">
          <Link to="/login" className="text-sm font-medium text-brand-600 hover:underline">
            {t('Back to login')}
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
