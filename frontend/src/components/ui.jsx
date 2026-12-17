import { useEffect } from 'react';
import { Loader2, X, Inbox } from 'lucide-react';
import { fileUrl } from '../api/client';
import { useLang } from '../context/LangContext';

export function PageHeader({ title, subtitle, children, icon: Icon }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-4">
        {Icon && (
          <div className="glass grid h-14 w-14 shrink-0 place-items-center rounded-[20px] text-pen">
            <Icon size={24} />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight sm:text-[2rem]">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-ink/60">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="no-print flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, action, children, className = '', bodyClass = 'p-5' }) {
  return (
    <div className={`card ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-ink/[.07] px-5 py-4">
          <h3 className="font-semibold text-ink">{title}</h3>
          {action}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </div>
  );
}

const tones = {
  brand: 'bg-pen/10 text-pen',
  green: 'bg-leaf/15 text-[#1d7a50]',
  red: 'bg-rose-500/10 text-rose-700',
  amber: 'bg-amber-400/15 text-amber-800',
  sky: 'bg-lagoon/15 text-[#147a99]',
  slate: 'bg-ink/[.06] text-ink/70',
  violet: 'bg-lotus/10 text-[#b8326f]',
};

export function StatCard({ label, value, icon: Icon, tone = 'brand', hint }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tones[tone]}`}>{Icon && <Icon size={22} />}</div>
      <div className="min-w-0">
        <div className="font-display text-[1.75rem] font-bold leading-none text-ink">{value ?? '–'}</div>
        <div className="mt-1 truncate text-sm text-ink/60">{label}</div>
        {hint && <div className="text-xs text-ink/45">{hint}</div>}
      </div>
    </div>
  );
}

export function Badge({ children, tone = 'slate' }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Spinner({ className = '' }) {
  return (
    <div className={`flex items-center justify-center py-16 text-pen ${className}`}>
      <Loader2 className="animate-spin" size={28} />
    </div>
  );
}

export function Empty({ text, children }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-14 text-center text-ink/40">
      <Inbox size={36} strokeWidth={1.5} />
      <p className="text-sm">{text || t('noData')}</p>
      {children}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/25 p-4 backdrop-blur-md sm:items-center" onMouseDown={onClose}>
      <div className={`modal-panel glass my-8 w-full rounded-[28px] ${wide ? 'max-w-3xl' : 'max-w-lg'}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-ink/[.07] px-6 py-4">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button className="btn-ghost" onClick={onClose} aria-label="✕">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      {children}
    </label>
  );
}

export function Avatar({ student, size = 40 }) {
  const initials = (student?.full_name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const style = { width: size, height: size, fontSize: size * 0.38 };
  if (student?.photo_path) return <img src={fileUrl(student.photo_path)} alt="" style={style} className="shrink-0 rounded-full object-cover ring-2 ring-white" />;
  const hue = [...String(student?.id || student?.full_name || '1')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <div style={{ ...style, background: `hsl(${hue} 70% 92%)`, color: `hsl(${hue} 55% 35%)` }} className="grid shrink-0 place-items-center rounded-full font-bold">
      {initials}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="no-print glass mb-5 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1.5">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
            value === t.value ? 'bg-ink text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25)]' : 'text-ink/60 hover:bg-white/70 hover:text-ink'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Stars({ value, onChange, size = 18 }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          onClick={() => onChange?.(n)}
          className={`${n <= value ? 'text-amber-400' : 'text-ink/15'} ${onChange ? 'hover:scale-110' : 'cursor-default'} transition`}
          style={{ fontSize: size }}
          aria-label={`${n} stars`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export function ReadOnlyBanner() {
  const { t } = useLang();
  return (
    <div className="no-print mb-4 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-2.5 text-sm text-amber-900 backdrop-blur">
      {t("You are viewing a previous academic year. Changes you make here are saved to that year's records.")}
    </div>
  );
}
