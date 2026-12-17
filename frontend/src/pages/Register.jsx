import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { User, Mail, Lock, KeyRound, Eye, EyeOff, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';
import { AuthShell } from './Login';
import { useLang } from '../context/LangContext';

function IconInput({ icon: Icon, right, ...props }) {
  return (
    <div className="relative">
      <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
      <input className="input pl-9 pr-10" {...props} />
      {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
    </div>
  );
}

export default function Register() {
  const { teacher, register } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirm: '', admin_key: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (teacher) return <Navigate to="/" replace />;

  const rules = [
    { ok: form.password.length >= 8, text: t('At least 8 characters') },
    { ok: /[A-Za-z]/.test(form.password) && /\d/.test(form.password), text: t('Letters and numbers') },
    { ok: form.password && form.password === form.confirm, text: t('Passwords match') },
  ];
  const valid = rules.every((r) => r.ok) && form.full_name.trim() && form.email && form.admin_key;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid) return toast.error(t('Please complete all fields correctly'));
    setBusy(true);
    try {
      await register({ full_name: form.full_name, email: form.email, password: form.password, admin_key: form.admin_key });
      toast.success(t('Welcome, {name}! Your account is ready.', { name: form.full_name.split(' ')[0] }));
      navigate('/');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const eye = (
    <button type="button" className="p-1 text-ink/40 hover:text-ink/70" onClick={() => setShow((s) => !s)} aria-label={t('Show password')}>
      {show ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );

  return (
    <AuthShell>
      <h2 className="text-2xl font-bold">{t('Create a teacher account')}</h2>
      <p className="mb-6 mt-1 text-sm text-ink/55">{t('Register once, then log in to your classroom workspace.')}</p>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="label">{t('Full name')}</span>
          <IconInput icon={User} value={form.full_name} onChange={set('full_name')} autoComplete="name" placeholder={t('e.g. Mrs. N. Perera')} required />
        </label>
        <label className="block">
          <span className="label">{t('email')}</span>
          <IconInput icon={Mail} type="email" value={form.email} onChange={set('email')} autoComplete="username" required />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t('password')}</span>
            <IconInput icon={Lock} type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete="new-password" right={eye} required />
          </label>
          <label className="block">
            <span className="label">{t('Confirm')}</span>
            <IconInput icon={Lock} type={show ? 'text' : 'password'} value={form.confirm} onChange={set('confirm')} autoComplete="new-password" required />
          </label>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {rules.map((r) => (
            <li key={r.text} className={`flex items-center gap-1 ${r.ok ? 'text-emerald-600' : 'text-ink/40'}`}>
              <Check size={13} /> {r.text}
            </li>
          ))}
        </ul>
        <label className="block">
          <span className="label">{t('Admin secret key')}</span>
          <IconInput icon={KeyRound} type="password" value={form.admin_key} onChange={set('admin_key')} autoComplete="off" required />
          <span className="mt-1 block text-xs text-ink/40">
            {t('The ADMIN_SECRET_KEY from backend/.env. It stops strangers from creating accounts.')}
          </span>
        </label>
        <button className="btn-liquid w-full justify-center disabled:opacity-50" disabled={busy || !valid}>
          {busy ? t('Creating account…') : t('Register & log in')}
        </button>
        <p className="text-center text-sm text-ink/55">
          {t('Already have an account?')}{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            {t('login')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
