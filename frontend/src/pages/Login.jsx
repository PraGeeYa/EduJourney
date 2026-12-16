import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Footer from '../components/Footer';
import toast from 'react-hot-toast';
import { GraduationCap, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';
import { useLang } from '../context/LangContext';

export function AuthShell({ children }) {
  const { t, lang, setLang } = useLang();
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-violet-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Link to="/home" className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 backdrop-blur">
            <GraduationCap size={24} />
          </div>
          <span className="font-display text-xl font-extrabold">EduJourney</span>
        </Link>
        <div>
          <h1 className="max-w-md text-4xl font-extrabold leading-tight text-white">{t('Smart Classroom & Student Development System')}</h1>
          <p className="mt-4 max-w-md text-lg text-brand-100">{t('tagline')}</p>
          <div className="mt-10 flex gap-3">
            {[3, 4, 5].map((g, i) => (
              <div key={g} className="rounded-2xl bg-white/10 px-5 py-4 backdrop-blur" style={{ transform: `translateY(${-i * 10}px)` }}>
                <div className="text-xs uppercase tracking-wider text-brand-200">{t('Year {n}', { n: i + 1 })}</div>
                <div className="text-lg font-bold">{t('Grade {g}', { g })}</div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-sm text-brand-200">{t('Private teacher workspace · Student data stays protected')}</p>
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-32 right-20 h-80 w-80 rounded-full bg-violet-400/20" />
      </div>
      <div className="relative flex min-h-screen items-center justify-center p-6 pb-28">
        <button type="button" className="btn-secondary absolute right-6 top-6 px-3 py-1.5" onClick={() => setLang(lang === 'en' ? 'si' : 'en')}>
          {lang === 'en' ? 'සිංහල' : 'English'}
        </button>
        <div className="w-full max-w-sm">
          {children}
          <Link to="/home" className="mt-6 block text-center text-sm text-slate-500 hover:text-brand-600">
            {t('Back to the home page')}
          </Link>
        </div>
        <div className="absolute inset-x-6 bottom-4">
          <Footer />
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const { teacher, login } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  if (teacher) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <h2 className="text-2xl font-bold">{t('Welcome back, Teacher')}</h2>
      <p className="mb-8 mt-1 text-sm text-slate-500">{t('Log in to your classroom workspace.')}</p>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="label">{t('email')}</span>
          <div className="relative">
            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
        </label>
        <label className="block">
          <span className="label">{t('password')}</span>
          <div className="relative">
            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
        </label>
        <button className="btn-primary w-full py-2.5" disabled={busy}>
          {busy ? t('Logging in…') : t('login')}
        </button>
        <div className="text-center">
          <Link to="/forgot-password" className="text-sm font-medium text-brand-600 hover:underline">
            {t('forgotPassword')}
          </Link>
        </div>
        <div className="relative py-2 text-center text-xs text-slate-400">
          <span className="relative z-10 bg-slate-50 px-3">{t('New teacher?')}</span>
          <div className="absolute inset-x-0 top-1/2 border-t border-slate-200" />
        </div>
        <Link to="/register" className="btn-secondary w-full py-2.5">
          {t('Create a teacher account')}
        </Link>
      </form>
    </AuthShell>
  );
}
