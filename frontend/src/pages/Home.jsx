import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, NotebookText, ClipboardList, CalendarCheck, FileText, TrendingUp, Contact, ShieldCheck, DatabaseBackup, Lock, LayoutDashboard } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import { L } from '../components/LessonPlanSheet';

// Moves the specular light on glass surfaces and the liquid in buttons toward the pointer
function useGlassLight() {
  useEffect(() => {
    const onMove = (e) => {
      const el = e.target.closest?.('.glass, .btn-liquid');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);
}

function Liquid() {
  return (
    <>
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="18" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" />
        </filter>
      </svg>
      <div className="liquid" aria-hidden="true">
        <div className="blob blob-pen" />
        <div className="blob blob-lotus" />
        <div className="blob blob-lagoon" />
        <div className="blob blob-leaf" />
      </div>
      <div className="grain" aria-hidden="true" />
    </>
  );
}

// A glass copy of the real lesson-plan page, written in "ballpoint" blue
function GlassLessonPage() {
  const rows = [
    [1, L.date, '2025.06.02'],
    [2, L.subject, 'මව්බස'],
    [4, L.unit, 'බදුලු ගමන පාඩම'],
    [6, L.learning_outcome, 'කොටස් කියවා පිළිතුරු ලියයි'],
  ];
  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <div className="glass float-slow rounded-[28px] p-7 si">
        <div className="mb-4 text-center text-[13px] font-semibold text-ink/80 underline underline-offset-4">{L.title}</div>
        <div className="space-y-2.5 text-[13px]">
          {rows.map(([n, label, v]) => (
            <div key={n} className="flex items-end gap-2">
              <span className="shrink-0 text-ink/60">
                {n}. {label} :-
              </span>
              <span className="flex-1 border-b border-dotted border-ink/30 pb-0.5 font-semibold text-pen">{v}</span>
            </div>
          ))}
          <div className="pt-1 text-ink/60">• {L.intro_activities}</div>
          {['මා ගිය චාරිකාවක් ගැන කීම', 'පෙළ පොතේ පාඩම කියවීම'].map((v, i) => (
            <div key={v} className="flex items-end gap-2 pl-3">
              <span className="text-ink/50">{'ab'[i]}.</span>
              <span className="flex-1 border-b border-dotted border-ink/30 pb-0.5 text-pen">{v}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="glass-chip absolute -left-8 -top-6 hidden rounded-2xl px-4 py-3 sm:block">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <CalendarCheck size={16} className="text-leaf" /> <span className="si">පැමිණීම සලකුණු කළා</span>
        </div>
      </div>
      <div className="glass-chip absolute -right-4 bottom-8 hidden rounded-2xl px-4 py-3 sm:block">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-lotus/15 text-[11px] font-bold text-lotus">5</span>
          <span className="si">ශිෂ්‍යත්ව සූදානම</span>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { t, lang, setLang } = useLang();
  const { teacher } = useAuth();
  useGlassLight();

  const journey = [
    { grade: 3, title: t('Meet the class'), body: t('Register every child with their full details, take the first attendance and enter the first term marks.') },
    { grade: 4, title: t('Same children, next grade'), body: t('Promote the class in one step. Grade 3 records stay, so you can see how each child has grown.') },
    { grade: 5, title: t('Ready for the scholarship'), body: t('Track Paper I and Paper II practice scores and print the final report cards.') },
  ];

  return (
    <div className="home" lang={lang}>
      <Liquid />

      {/* Navigation */}
      <header className="sticky top-0 z-30 px-4 pt-4 sm:px-8">
        <nav className="glass mx-auto flex max-w-6xl items-center gap-3 rounded-full py-2 pl-3 pr-2">
          <Link to="/home" className="flex items-center gap-2.5 rounded-full pr-2">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-white">
              <GraduationCap size={20} />
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight">EduJourney</span>
          </Link>
          <div className="ml-6 hidden gap-1 text-[15px] font-semibold md:flex">
            <a href="#journey" className="rounded-full px-3 py-2 hover:bg-white/50">{t('The journey')}</a>
            <a href="#features" className="rounded-full px-3 py-2 hover:bg-white/50">{t('Features')}</a>
            <a href="#privacy" className="rounded-full px-3 py-2 hover:bg-white/50">{t('Privacy')}</a>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => setLang(lang === 'en' ? 'si' : 'en')} className="glass-chip rounded-full px-3 py-2 text-sm font-bold">
              {lang === 'en' ? 'සිං' : 'EN'}
            </button>
            {teacher ? (
              <Link to="/" className="btn-liquid !py-2.5 text-sm">
                <LayoutDashboard size={16} /> {t('Open my classroom')}
              </Link>
            ) : (
              <Link to="/login" className="btn-liquid !py-2.5 text-sm">
                {t('login')}
              </Link>
            )}
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-16 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
        <div>
          <div className="rise glass-chip mb-7 inline-flex max-w-full items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold" style={{ animationDelay: '.05s' }}>
            <span className="h-2 w-2 rounded-full bg-leaf" /> {t('A private workspace for one class teacher')}
          </div>
          <h1 className="si rise text-[clamp(1.85rem,4.3vw,3.5rem)] font-bold leading-[1.3] tracking-tight text-ink sm:[&>span]:whitespace-nowrap" style={{ animationDelay: '.15s' }}>
            <span>{t('One teacher.')}</span>
            <br />
            <span>{t('Three years.')}</span>
            <br />
            <span className="relative inline-block">
              {t("Every child's journey.")}
              <svg className="pen-stroke absolute -bottom-3 left-0 w-full" viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true">
                <path d="M4 16 C 120 4, 240 22, 360 10 S 560 6, 596 14" fill="none" stroke="#2e4bd8" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="rise mt-8 max-w-[34rem] text-lg leading-relaxed text-ink/75" style={{ animationDelay: '.3s' }}>
            {t('Students, marks, attendance and your multi-level lesson plans in one place, for the same class from Grade 3 to Grade 5.')}
          </p>
          <div className="rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: '.45s' }}>
            {teacher ? (
              <Link to="/" className="btn-liquid">
                <LayoutDashboard size={18} /> {t('Open my classroom')}
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-liquid">
                  {t('login')}
                </Link>
                <Link to="/register" className="btn-glass glass-chip">
                  {t('Create a teacher account')}
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="rise" style={{ animationDelay: '.35s' }}>
          <GlassLessonPage />
        </div>
      </section>

      {/* Journey: a real sequence, so it is numbered */}
      <section id="journey" className="mx-auto max-w-6xl scroll-mt-28 px-5 py-20 sm:px-8">
        <h2 className="si max-w-2xl text-[clamp(1.8rem,3.4vw,2.6rem)] font-bold leading-tight">{t('Three years with the same class')}</h2>
        <p className="mt-3 max-w-xl text-ink/70">{t('Nothing is lost when the class moves up. Every mark, note and photo follows the child.')}</p>
        <div className="relative mt-14">
          <svg className="absolute left-0 top-[52px] hidden h-6 w-full lg:block" viewBox="0 0 1000 24" preserveAspectRatio="none" aria-hidden="true">
            <path className="journey-line" d="M40 12 C 250 -8, 350 32, 500 12 S 760 -8, 960 12" fill="none" stroke="#2e4bd8" strokeOpacity=".45" strokeWidth="3" />
          </svg>
          <ol className="relative grid gap-6 lg:grid-cols-3">
            {journey.map((j, i) => (
              <li key={j.grade} className={`glass rounded-[26px] p-7 ${i === 1 ? 'lg:translate-y-10' : ''}`}>
                <div className="font-display text-[64px] font-extrabold leading-none text-pen/90">{j.grade}</div>
                <div className="si mt-1 text-sm font-semibold text-ink/60">{t('Grade {g}', { g: j.grade })}</div>
                <h3 className="si mt-5 text-xl font-bold">{j.title}</h3>
                <p className="mt-2 leading-relaxed text-ink/70">{j.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features: mixed sizes, lesson plans lead */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-28 px-5 py-24 sm:px-8">
        <h2 className="si max-w-2xl text-[clamp(1.8rem,3.4vw,2.6rem)] font-bold leading-tight">{t('Everything a class teacher writes, in one place')}</h2>
        <div className="mt-12 grid gap-5 md:grid-cols-6">
          <article className="glass rounded-[32px] p-8 md:col-span-4 md:row-span-2">
            <NotebookText className="text-pen" size={30} />
            <h3 className="si mt-5 text-2xl font-bold">{t('Lesson plans, the way you already write them')}</h3>
            <p className="mt-3 max-w-lg leading-relaxed text-ink/70">
              {t('The same numbered sections as your lesson-plan book. Copy a lesson to a new date, add a worksheet picture, and print a whole book with its cover.')}
            </p>
            <div className="si mt-8 grid gap-2 text-sm sm:grid-cols-2">
              {[L.intro_activities, L.practice_activities, L.assessment_activity, L.remedial_activities].map((x) => (
                <div key={x} className="glass-chip rounded-xl px-4 py-2.5 font-semibold">• {x}</div>
              ))}
            </div>
          </article>
          <article className="glass rounded-[24px] p-6 md:col-span-2">
            <ClipboardList className="text-lotus" size={26} />
            <h3 className="si mt-4 text-lg font-bold">{t('Marks like a spreadsheet')}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{t('Type marks with the arrow keys. Totals, averages and ranks are worked out for you.')}</p>
          </article>
          <article className="glass rounded-[24px] p-6 md:col-span-2">
            <CalendarCheck className="text-leaf" size={26} />
            <h3 className="si mt-4 text-lg font-bold">{t('Attendance in seconds')}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{t('Mark the absent children, then mark the rest present with one tap.')}</p>
          </article>
          <article className="glass rounded-[24px] p-6 md:col-span-2">
            <TrendingUp className="text-pen" size={26} />
            <h3 className="si mt-4 text-lg font-bold">{t('See who needs help')}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{t('Children whose marks are falling or below the support level are listed for you.')}</p>
          </article>
          <article className="glass rounded-[24px] p-6 md:col-span-2">
            <FileText className="text-lotus" size={26} />
            <h3 className="si mt-4 text-lg font-bold">{t('Reports ready to print')}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{t('Report cards, result sheets and attendance registers as PDF or Excel.')}</p>
          </article>
          <article className="glass rounded-[24px] p-6 md:col-span-2">
            <Contact className="text-leaf" size={26} />
            <h3 className="si mt-4 text-lg font-bold">{t('Parents one tap away')}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{t('Guardian phone numbers and notes from every parent meeting.')}</p>
          </article>
        </div>
      </section>

      {/* Privacy */}
      <section id="privacy" className="mx-auto max-w-6xl scroll-mt-28 px-5 py-20 sm:px-8">
        <div className="glass grid gap-8 rounded-[36px] p-8 sm:p-12 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <ShieldCheck size={34} className="text-leaf" />
            <h2 className="si mt-5 text-[clamp(1.6rem,3vw,2.2rem)] font-bold leading-tight">{t("Children's information stays with their teacher")}</h2>
          </div>
          <ul className="grid gap-5">
            {[
              [Lock, t('Only teachers with the admin key can create an account. There are no public pages about any child.')],
              [ShieldCheck, t('Photos and certificates are private files, shown only after you log in.')],
              [DatabaseBackup, t('Download a full backup every week and restore it on any computer.')],
            ].map(([Icon, text]) => (
              <li key={text} className="flex gap-4">
                <span className="glass-chip grid h-11 w-11 shrink-0 place-items-center rounded-2xl">
                  <Icon size={19} className="text-pen" />
                </span>
                <p className="pt-2.5 leading-relaxed text-ink/75">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Final call to action */}
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 text-center sm:px-8">
        <h2 className="si text-[clamp(1.8rem,3.6vw,2.8rem)] font-bold">{t('Start with this year’s class')}</h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {teacher ? (
            <Link to="/" className="btn-liquid">
              <LayoutDashboard size={18} /> {t('Open my classroom')}
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn-liquid">
                {t('Create a teacher account')}
              </Link>
              <Link to="/login" className="btn-glass glass-chip">
                {t('login')}
              </Link>
            </>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 pb-8 sm:px-8">
        <div className="glass rounded-[24px] px-6 py-5">
          <Footer variant="glass" />
        </div>
      </div>
    </div>
  );
}
