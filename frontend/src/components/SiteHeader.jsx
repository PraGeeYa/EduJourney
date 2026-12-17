import { Link, NavLink } from 'react-router-dom';
import { GraduationCap, LayoutDashboard } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';

// Glass header for the public pages (home, login, register, forgot password)
export default function SiteHeader({ sections = false }) {
  const { t, lang, setLang } = useLang();
  const { teacher } = useAuth();
  const link = ({ isActive }) => `rounded-full px-3 py-2 transition hover:bg-white/60 ${isActive ? 'bg-white/70' : ''}`;
  return (
    <header className="sticky top-0 z-30 px-4 pt-4 sm:px-8">
      <nav className="glass mx-auto flex max-w-6xl items-center gap-2 rounded-full py-2 pl-3 pr-2">
        <Link to="/home" className="flex items-center gap-2.5 rounded-full pr-2">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-white">
            <GraduationCap size={20} />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight text-ink">EduJourney</span>
        </Link>
        {sections && (
          <div className="ml-6 hidden gap-1 text-[15px] font-semibold text-ink md:flex">
            <a href="#journey" className="rounded-full px-3 py-2 hover:bg-white/60">{t('The journey')}</a>
            <a href="#features" className="rounded-full px-3 py-2 hover:bg-white/60">{t('Features')}</a>
            <a href="#privacy" className="rounded-full px-3 py-2 hover:bg-white/60">{t('Privacy')}</a>
          </div>
        )}
        <div className="ml-auto flex items-center gap-2 text-sm font-semibold text-ink">
          <button onClick={() => setLang(lang === 'en' ? 'si' : 'en')} className="glass-chip rounded-full px-3 py-2 font-bold" title={lang === 'en' ? 'සිංහලට මාරු වන්න' : 'Switch to English'}>
            {lang === 'en' ? 'සිං' : 'EN'}
          </button>
          {teacher ? (
            <Link to="/" className="btn-liquid !px-4 !py-2.5 text-sm">
              <LayoutDashboard size={16} /> <span className="hidden sm:inline">{t('Open my classroom')}</span>
            </Link>
          ) : (
            <>
              {!sections && (
                <NavLink to="/register" className={(s) => `hidden sm:block ${link(s)}`}>
                  {t('Create a teacher account')}
                </NavLink>
              )}
              <Link to="/login" className="btn-liquid !px-4 !py-2.5 text-sm">
                {t('login')}
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
