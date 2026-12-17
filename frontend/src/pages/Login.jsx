import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Footer from '../components/Footer';
import LiquidBackground from '../components/LiquidBackground';
import SiteHeader from '../components/SiteHeader';
import toast from 'react-hot-toast';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';
import { useLang } from '../context/LangContext';

export function AuthShell({ children }) {
  const { t, lang } = useLang();
  return (
    <div className="home flex min-h-screen flex-col" lang={lang}>
      <LiquidBackground />
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_440px]">
        <div className="hidden lg:block">
          <h1 className="si text-[clamp(2rem,3.6vw,3rem)] font-bold leading-[1.3] text-ink">{t('Smart Classroom & Student Development System')}</h1>
          <p className="mt-4 max-w-md text-lg text-ink/70">{t('tagline')}</p>
          <ol className="mt-10 flex gap-3">
            {[3, 4, 5].map((g, i) => (
              <li key={g} className="glass rounded-[22px] px-6 py-4" style={{ transform: `translateY(${-i * 12}px)` }}>
                <div className="font-display text-4xl font-extrabold leading-none text-pen">{g}</div>
                <div className="si mt-1 text-sm font-semibold text-ink/60">{t('Grade {g}', { g })}</div>
              </li>
            ))}
          </ol>
          <p className="mt-10 flex items-center gap-2 text-sm text-ink/60">
            <Lock size={14} /> {t('Private teacher workspace · Student data stays protected')}
          </p>
        </div>
        <div className="w-full">
          <div className="glass rise rounded-[32px] p-7 sm:p-9">{children}</div>
          <Link to="/home" className="mt-5 block text-center text-sm font-semibold text-ink/60 hover:text-pen">
            {t('Back to the home page')}
          </Link>
        </div>
      </main>
      <div className="mx-auto w-full max-w-6xl px-5 pb-6 sm:px-8">
        <div className="glass rounded-[22px] px-6 py-4">
          <Footer variant="glass" />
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
      <p className="mb-8 mt-1 text-sm text-ink/55">{t('Log in to your classroom workspace.')}</p>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="label">{t('email')}</span>
          <div className="relative">
            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
            <input className="input pl-9" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
        </label>
        <label className="block">
          <span className="label">{t('password')}</span>
          <div className="relative">
            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
            <input className="input pl-9" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
        </label>
        <button className="btn-liquid w-full justify-center" disabled={busy}>
          {busy ? t('Logging in…') : t('login')}
        </button>
        <div className="text-center">
          <Link to="/forgot-password" className="text-sm font-medium text-brand-600 hover:underline">
            {t('forgotPassword')}
          </Link>
        </div>
        <div className="relative py-2 text-center text-xs text-ink/40">
          <span className="relative z-10 rounded-full bg-white/70 px-3">{t('New teacher?')}</span>
          <div className="absolute inset-x-0 top-1/2 border-t border-ink/10" />
        </div>
        <Link to="/register" className="btn-glass glass-chip w-full justify-center">
          {t('Create a teacher account')}
        </Link>
      </form>
    </AuthShell>
  );
}
