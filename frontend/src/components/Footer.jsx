import { Github, Heart } from 'lucide-react';
import { useLang } from '../context/LangContext';

export const DEVELOPER = {
  name: 'Prageeth Weerasekara',
  handle: 'PraGeeYa',
  github: 'https://github.com/PraGeeYa',
};

// Credit line shown at the bottom of every page
export default function Footer({ variant = 'app' }) {
  const { t } = useLang();
  const year = new Date().getFullYear();
  const glass = variant === 'glass';
  return (
    <footer className={`no-print ${glass ? 'text-ink/70' : 'text-slate-500'} text-sm`}>
      <div className={`flex flex-col items-center justify-between gap-3 sm:flex-row ${glass ? '' : 'border-t border-slate-200 pt-5'}`}>
        <p>© {year} EduJourney</p>
        <p className="flex items-center gap-1.5">
          {t('Designed & developed by')}{' '}
          <a
            href={DEVELOPER.github}
            target="_blank"
            rel="noreferrer"
            className={`group inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold transition ${
              glass ? 'glass-chip text-ink hover:text-ink' : 'text-brand-700 hover:bg-brand-50'
            }`}
          >
            <Github size={14} className="transition group-hover:rotate-12" />
            {DEVELOPER.name} <span className="font-normal opacity-70">({DEVELOPER.handle})</span>
          </a>
          <Heart size={13} className="fill-rose-400 text-rose-400" aria-hidden="true" />
        </p>
      </div>
    </footer>
  );
}
