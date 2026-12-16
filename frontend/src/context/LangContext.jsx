import { createContext, useCallback, useContext, useState } from 'react';
import { translations } from '../i18n/translations';

// Sinhala is the default language. The සිං / EN button switches to English.
const KEY = 'edujourney_language';
const LangContext = createContext(null);

// Current language for code outside React (error messages, date formatting)
let currentLang = localStorage.getItem(KEY) || 'si';
export const getLang = () => currentLang;

/**
 * Translate a key or an English sentence.
 *   tr('Save')                      → 'සුරකින්න'
 *   tr('{n} students', { n: 35 })   → 'සිසුන් 35'
 * Anything without a Sinhala translation is shown in English.
 */
export function tr(key, vars, lang = currentLang) {
  if (key === null || key === undefined) return key;
  let s = lang === 'si' ? translations.si[key] ?? translations.en[key] ?? key : translations.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(currentLang);
  const setLang = (l) => {
    currentLang = l;
    localStorage.setItem(KEY, l);
    document.documentElement.lang = l;
    setLangState(l);
  };
  document.documentElement.lang = lang;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const t = useCallback((key, vars) => tr(key, vars, lang), [lang]);
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
