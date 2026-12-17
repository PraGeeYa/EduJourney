import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, NotebookText, Users, ClipboardList, CalendarCheck, GraduationCap, TrendingUp, Contact, FileText,
  CalendarRange, ArrowUpCircle, Archive, Settings, DatabaseBackup, LogOut, Menu, X, Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import api from '../api/client';
import { Avatar } from './ui';
import Footer from './Footer';
import LiquidBackground from './LiquidBackground';

const NAV = [
  { section: 'mainMenu', items: [
    { to: '/', key: 'dashboard', icon: LayoutDashboard, end: true },
    { to: '/students', key: 'students', icon: Users },
    { to: '/lesson-plans', key: 'lessonPlans', icon: NotebookText },
  ] },
  { section: 'academicManagement', items: [
    { to: '/exams', key: 'exams', icon: ClipboardList },
    { to: '/attendance', key: 'attendance', icon: CalendarCheck },
    { to: '/scholarship', key: 'scholarship', icon: GraduationCap },
    { to: '/progress', key: 'progress', icon: TrendingUp },
  ] },
  { section: 'classroomManagement', items: [
    { to: '/parents', key: 'parents', icon: Contact },
    { to: '/reports', key: 'reports', icon: FileText },
  ] },
  { section: 'system', items: [
    { to: '/years', key: 'years', icon: CalendarRange },
    { to: '/promotion', key: 'promotion', icon: ArrowUpCircle },
    { to: '/archive', key: 'archive', icon: Archive },
    { to: '/settings', key: 'settings', icon: Settings },
    { to: '/backup', key: 'backup', icon: DatabaseBackup },
  ] },
];

function Sidebar({ open, onClose }) {
  const { t } = useApp();
  const { teacher, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-ink/30 backdrop-blur-sm lg:hidden" onClick={onClose} />}
      <aside
        className={`glass no-print fixed bottom-3 left-3 top-3 z-40 flex w-64 flex-col rounded-[28px] transition-transform duration-300 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-[110%]'
        }`}
      >
        <div className="flex items-center gap-3 px-5 pb-4 pt-5">
          <Link to="/home" className="flex items-center gap-3" title={t('Back to the home page')}>
            <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white shadow-[0_8px_20px_-8px_rgba(20,33,92,.8)]">
              <GraduationCap size={22} />
            </span>
            <span>
              <span className="block font-display text-lg font-extrabold leading-tight text-ink">EduJourney</span>
              <span className="block text-xs text-ink/55">{t('teacherWorkspace')}</span>
            </span>
          </Link>
          <button className="btn-ghost ml-auto lg:hidden" onClick={onClose} aria-label="✕">
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 pb-3">
          {NAV.map((group) => (
            <div key={group.section}>
              <div className="mb-1 px-3 text-xs font-semibold text-ink/40">{t(group.section)}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-ink text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_10px_22px_-12px_rgba(20,33,92,.9)]'
                        : 'text-ink/70 hover:bg-white/70 hover:text-ink'
                    }`
                  }
                >
                  <item.icon size={18} className="shrink-0" />
                  <span className="truncate">{t(item.key)}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="m-3 mt-0 flex items-center gap-3 rounded-2xl bg-white/55 p-2.5 pl-3 shadow-[inset_0_1px_0_#fff]">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-pen to-lotus text-sm font-bold text-white">
            {(teacher?.full_name || 'T')[0]}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{teacher?.full_name}</span>
          <button
            className="btn-ghost px-2 hover:!bg-rose-50 hover:!text-rose-600"
            title={t('logout')}
            aria-label={t('logout')}
            onClick={() => {
              logout();
              navigate('/home');
            }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
    </>
  );
}

// Universal student search
function GlobalSearch() {
  const { t } = useApp();
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useRef();

  useEffect(() => {
    if (!q.trim()) return setResults([]);
    const id = setTimeout(() => api.get('/analytics/search', { params: { q } }).then((r) => setResults(r.data)), 200);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        ref.current?.querySelector('input')?.focus();
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', key);
    };
  }, []);

  const go = (s) => {
    navigate(`/students/${s.id}`);
    setQ('');
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
      <input
        className="input rounded-full pl-9 pr-14"
        placeholder={t('searchStudents')}
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => e.key === 'Enter' && results[0] && go(results[0])}
      />
      <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-ink/10 bg-white/70 px-1.5 text-[10px] text-ink/45 sm:block">Ctrl K</kbd>
      {open && q && (
        <div className="glass absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl">
          {results.length === 0 && <div className="px-4 py-3 text-sm text-ink/40">{t('No students found')}</div>}
          {results.map((s) => (
            <button key={s.id} onClick={() => go(s)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-white/70">
              <Avatar student={s} size={32} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{s.full_name}</div>
                <div className="text-xs text-ink/55">
                  {t('Adm.')} {s.admission_no}
                </div>
              </div>
              {s.status !== 'active' && <span className="text-xs text-amber-600">{t(s.status)}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { years, yearId, setYearId, lang, setLang, t } = useApp();
  const { teacher } = useAuth();

  return (
    <div className="min-h-screen">
      <LiquidBackground calm />
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="app-shell flex min-h-screen flex-col lg:pl-[17.5rem]">
        <header className="no-print sticky top-0 z-20 px-3 pt-3 lg:px-6">
          <div className="glass flex items-center gap-2 rounded-full py-2 pl-2 pr-2 sm:gap-3 sm:pl-3">
            <button className="btn-ghost lg:hidden" onClick={() => setOpen(true)} aria-label={t('Menu')}>
              <Menu size={20} />
            </button>
            <GlobalSearch />
            <div className="ml-auto flex items-center gap-2">
              <select className="input hidden w-auto rounded-full py-2 font-semibold sm:block" value={yearId || ''} onChange={(e) => setYearId(e.target.value)} title={t('Academic year')}>
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {t('Grade {g} – {y}', { g: y.grade, y: y.year })}
                    {y.is_current ? ` (${t('current')})` : ''}
                  </option>
                ))}
              </select>
              <button className="glass-chip rounded-full px-3 py-2 text-sm font-bold text-ink" onClick={() => setLang(lang === 'en' ? 'si' : 'en')} title={lang === 'en' ? 'සිංහලට මාරු වන්න' : 'Switch to English'}>
                {lang === 'en' ? 'සිං' : 'EN'}
              </button>
              <span className="hidden h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-pen to-lotus text-sm font-bold text-white md:grid" title={teacher?.full_name}>
                {(teacher?.full_name || 'T')[0]}
              </span>
            </div>
          </div>
          {/* Year picker on phones */}
          <select className="input mt-2 rounded-full py-2 font-semibold sm:hidden" value={yearId || ''} onChange={(e) => setYearId(e.target.value)} title={t('Academic year')}>
            {years.map((y) => (
              <option key={y.id} value={y.id}>
                {t('Grade {g} – {y}', { g: y.grade, y: y.year })}
                {y.is_current ? ` (${t('current')})` : ''}
              </option>
            ))}
          </select>
        </header>
        <main className="print-area mx-auto w-full max-w-7xl flex-1 px-3 py-6 lg:px-6 lg:py-8">
          <Outlet />
        </main>
        <div className="no-print mx-auto w-full max-w-7xl px-3 pb-4 lg:px-6">
          <div className="glass rounded-[22px] px-5 py-4">
            <Footer variant="glass" />
          </div>
        </div>
      </div>
    </div>
  );
}
