// Printable "බහුතල පාඩම් සටහන" (lesson plan) page and book cover.
// Layout follows the paper lesson-plan book used in Sri Lankan primary schools.
import { fileUrl } from '../api/client';

// Field labels exactly as printed in the lesson-plan book
export const L = {
  title: 'බහුතල පාඩම් සටහන',
  date: 'දිනය',
  subject: 'විෂයය',
  duration: 'කාලය',
  minutes: 'විනාඩි',
  unit: 'විෂය ක්ෂේත්‍රය /ඒකකය',
  competency: 'නිපුණතාවය',
  learning_outcome: 'ඉගෙනුම් පලය',
  resources: 'ඉගෙනුම් සම්පත්',
  methods: 'ඉගෙනුම් ක්‍රමවේද',
  strategies: 'ඉගෙනුම් ඉගැන්වීම් ක්‍රමෝපායයන්',
  intro_activities: 'හඳුන්වා දීමේ ක්‍රියාකාරකම',
  practice_activities: 'භාවිත ක්‍රියාකාරකම',
  assessment_activity: 'තක්සේරු ක්‍රියාකාරකම',
  remedial_activities: 'ප්‍රතිකාර්ය ක්‍රියාකාරකම',
  feed_forward: 'ඉදිරි පෝෂණය',
  consolidation_activity: 'තහවුරු කිරීමේ ක්‍රියාකාරකම',
  annex: 'ඇමුණුම',
  teacher_sign: 'ගුරු අත්සන',
  principal_sign: 'විදුහල්පති අත්සන',
  remarks: 'නිරීක්ෂණ',
  grade: 'ශ්‍රේණිය',
  subjectWord: 'විෂයය',
};

export const LETTERS = 'abcdefghij'.split('');
export const fmtPlanDate = (d) => (d ? d.replaceAll('-', '.') : '');

// Text written on the dotted line
function Line({ children, className = '' }) {
  return <div className={`min-h-[1.9em] whitespace-pre-wrap border-b border-dotted border-slate-500 pb-0.5 leading-[1.9em] ${className}`}>{children || ' '}</div>;
}

function Row({ no, label, children }) {
  return (
    <div className="flex items-start gap-2">
      <span className="w-6 shrink-0 text-right">{no}.</span>
      <span className="shrink-0 whitespace-nowrap">{label} :-</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function Bullet({ label }) {
  return (
    <div className="mt-3 flex items-center gap-2 pl-14 text-[13px]">
      <span>•</span> {label}
    </div>
  );
}

function Lettered({ items }) {
  const list = items?.filter((x) => x && x.trim()).length ? items.filter((x) => x && x.trim()) : [''];
  return (
    <div className="space-y-1 pl-6">
      {list.map((t, i) => (
        <div key={i} className="flex gap-2">
          <span className="w-4 shrink-0 pt-1">{LETTERS[i]}.</span>
          <Line className="flex-1">{t}</Line>
        </div>
      ))}
    </div>
  );
}

// Two A4 pages per lesson, like the book:
// page 1 = items 1–9 up to the remedial activity, page 2 = feed forward, consolidation, annex and signatures
export function PlanSheet({ plan }) {
  return (
    <div className="lp-stack flex flex-col gap-6">
      <div className="lp-sheet mx-auto bg-white font-sinhala text-[14.5px] text-slate-900">
        <h2 className="mb-5 text-center text-[15px] font-semibold underline underline-offset-4">{L.title}</h2>
        <div className="space-y-1.5">
          <Row no={1} label={L.date}>
            <Line className="w-48">{fmtPlanDate(plan.date)}</Line>
          </Row>
          <Row no={2} label={L.subject}>
            <Line className="w-72">{plan.subject}</Line>
          </Row>
          <Row no={3} label={L.duration}>
            <div className="pt-0.5 leading-[1.9em]">
              {L.minutes} {plan.duration || 60}
            </div>
          </Row>
          <Row no={4} label={L.unit}>
            <Line>{plan.unit}</Line>
          </Row>
          <Row no={5} label={L.competency}>
            <Line>{plan.competency}</Line>
          </Row>
          <Row no={6} label={L.learning_outcome}>
            <Line>{plan.learning_outcome}</Line>
          </Row>
          <Row no={7} label={L.resources}>
            <Line>{plan.resources}</Line>
          </Row>
          <Row no={8} label={L.methods}>
            <Line>{plan.methods}</Line>
          </Row>
          <Row no={9} label={L.strategies}>
            <span />
          </Row>
        </div>

        <Bullet label={L.intro_activities} />
        <Lettered items={plan.intro_activities} />

        <Bullet label={L.practice_activities} />
        <Lettered items={plan.practice_activities} />

        <Bullet label={L.assessment_activity} />
        <div className="pl-6">
          <Line>{plan.assessment_activity}</Line>
        </div>

        <Bullet label={L.remedial_activities} />
        <Lettered items={plan.remedial_activities} />
      </div>

      <div className="lp-sheet mx-auto flex flex-col bg-white font-sinhala text-[14.5px] text-slate-900">
        <Bullet label={L.feed_forward} />
        <div className="pl-6">
          <Line>{plan.feed_forward}</Line>
        </div>

        <Bullet label={L.consolidation_activity} />
        <div className="pl-6">
          <Line>{plan.consolidation_activity}</Line>
        </div>

        <div className="mt-6 text-center text-[13px]">✲ {L.annex}</div>
        <div className="lp-annex mt-1 flex-1 border border-slate-600 p-5">
          {plan.annex && <div className="whitespace-pre-wrap text-[16px] leading-relaxed">{plan.annex}</div>}
          {plan.annex_image && <img src={fileUrl(plan.annex_image)} alt="" className="mx-auto mt-4 max-h-[150mm] max-w-full object-contain" />}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-10 text-[13px]">
          <div>
            <div className="h-10" />
            <div className="border-t border-dotted border-slate-500 pt-1 text-center">{L.teacher_sign}</div>
          </div>
          <div>
            {plan.principal_remarks ? <div className="mb-1 text-center italic">{plan.principal_remarks}</div> : <div className="h-6" />}
            <div className="h-4" />
            <div className="border-t border-dotted border-slate-500 pt-1 text-center">{L.principal_sign}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Original stacked-books drawing for the cover
function BooksArt() {
  return (
    <svg viewBox="0 0 260 200" className="mx-auto h-44 w-56" aria-hidden="true">
      <ellipse cx="130" cy="120" rx="110" ry="70" fill="#fde68a" opacity=".45" />
      <g stroke="#3f3f46" strokeWidth="2" strokeLinejoin="round">
        <path d="M45 150 L190 150 L215 170 L70 172 Z" fill="#fafaf9" />
        <path d="M40 132 L185 132 L190 150 L45 150 Z" fill="#92400e" />
        <path d="M60 110 L200 108 L205 128 L62 131 Z" fill="#f5f5f4" />
        <path d="M55 92 L195 90 L200 108 L60 110 Z" fill="#15803d" />
        <path d="M70 70 L210 66 L214 86 L72 90 Z" fill="#f5f5f4" />
        <path d="M65 48 L205 44 L210 66 L70 70 Z" fill="#b91c1c" />
        <path d="M95 52 L180 50" stroke="#fcd34d" strokeWidth="1.5" fill="none" />
        <path d="M95 63 L180 61" stroke="#fcd34d" strokeWidth="1.5" fill="none" />
      </g>
      <path d="M180 172 C185 185 200 190 212 188" stroke="#3f3f46" strokeWidth="2" fill="none" />
    </svg>
  );
}

export function CoverSheet({ cover }) {
  return (
    <div className="lp-sheet mx-auto bg-white font-sinhala text-slate-800">
      <div className="flex h-full min-h-[250mm] flex-col items-center border-[3px] border-double border-slate-600 px-10 py-14 text-center">
        <h1 className="text-[40px] font-normal tracking-wide text-slate-600">{L.title}</h1>
        <div className="mt-6 text-[44px] text-slate-600" style={{ fontFamily: 'Georgia, serif' }}>
          {cover.year}
        </div>
        <div className="my-14">
          <BooksArt />
        </div>
        <div className="text-[22px]">
          {cover.subject} {L.subjectWord}
        </div>
        <div className="mt-4 text-[22px]">
          {cover.grade} {L.grade} {cover.className}
        </div>
        <div className="mt-8 text-4xl">⭐</div>
        <div className="mt-auto w-full space-y-3 pt-10 text-right text-[18px]">
          <div>{cover.teacher}</div>
          <div>{cover.school}</div>
        </div>
      </div>
    </div>
  );
}
