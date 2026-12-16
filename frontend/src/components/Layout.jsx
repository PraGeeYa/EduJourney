import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, NotebookText, Users, ClipboardList, CalendarCheck, GraduationCap, TrendingUp, Contact, FileText,
  CalendarRange, ArrowUpCircle, Archive, Settings, DatabaseBackup, LogOut, Menu, X, Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import api from '../api/client';
import { Avatar } from './ui';
import Footer from './Footer';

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
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} />}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-lg shadow-brand-200">
            <GraduationCap size={22} />
          </div>
          <div>
            <div className="text-lg font-extrabold leading-tight text-slate-900">EduJourney</div>
            <div className="text-xs text-slate-500">{t('teacherWorkspace')}</div>
          </div>
          <button className="btn-ghost ml-auto lg:hidden" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
          {NAV.map((group) => (
            <div key={group.section}>
              <div className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{t(group.section)}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm font-medium transition ${
                      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  <item.icon size={18} />
                  {t(item.key)}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-3">
          <button
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={18} /> {t('logout')}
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
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        className="input pl-9 pr-14"
        placeholder={t('searchStudents')}
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => e.key === 'Enter' && results[0] && go(results[0])}
      />
      <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 px-1.5 text-[10px] text-slate-400 sm:block">Ctrl K</kbd>
      {open && q && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          {results.length === 0 && <div className="px-4 py-3 text-sm text-slate-400">{t('No students found')}</div>}
          {results.map((s) => (
            <button key={s.id} onClick={() => go(s)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50">
              <Avatar student={s} size={32} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{s.full_name}</div>
                <div className="text-xs text-slate-500">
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
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="app-shell lg:pl-64">
        <header className="no-print sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur lg:px-8">
          <button className="btn-ghost lg:hidden" onClick={() => setOpen(true)} aria-label={t('Menu')}>
            <Menu size={20} />
          </button>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-2">
            <select className="input w-auto py-1.5 font-semibold" value={yearId || ''} onChange={(e) => setYearId(e.target.value)} title={t('Academic year')}>
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {t('Grade {g} – {y}', { g: y.grade, y: y.year })}
                  {y.is_current ? ` (${t('current')})` : ''}
                </option>
              ))}
            </select>
            <button className="btn-secondary px-3 py-1.5" onClick={() => setLang(lang === 'en' ? 'si' : 'en')} title={lang === 'en' ? 'සිංහලට මාරු වන්න' : 'Switch to English'}>
              {lang === 'en' ? 'සිං' : 'EN'}
            </button>
            <div className="hidden items-center gap-2 pl-2 md:flex">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">
                {(teacher?.full_name || 'T')[0]}
              </div>
              <div className="text-sm font-semibold">{teacher?.full_name}</div>
            </div>
          </div>
        </header>
        <main className="print-area mx-auto max-w-7xl p-4 lg:p-8">
          <Outlet />
        </main>
        <div className="mx-auto max-w-7xl px-4 pb-6 lg:px-8">
          <Footer />
        </div>
      </div>
    </div>
  );
}
