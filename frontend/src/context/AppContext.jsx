import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';
import { useLang } from './LangContext';

const AppContext = createContext(null);
const YEAR_KEY = 'edujourney_year';

// Holds academic years, the selected year, school settings and the language
export function AppProvider({ children }) {
  const [years, setYears] = useState([]);
  const [yearId, setYearIdState] = useState(() => sessionStorage.getItem(YEAR_KEY) || null);
  const [settings, setSettings] = useState(null);
  const { lang, setLang, t } = useLang();

  const loadYears = useCallback(async () => {
    const r = await api.get('/years');
    setYears(r.data);
    setYearIdState((cur) => {
      if (cur && r.data.some((y) => y.id === cur)) return cur;
      return r.data.find((y) => y.is_current)?.id || r.data[r.data.length - 1]?.id || null;
    });
    return r.data;
  }, []);

  const loadSettings = useCallback(async () => {
    const r = await api.get('/settings');
    setSettings(r.data);
    return r.data;
  }, []);

  useEffect(() => {
    loadYears();
    loadSettings();
  }, [loadYears, loadSettings]);

  const setYearId = (id) => {
    sessionStorage.setItem(YEAR_KEY, id);
    setYearIdState(String(id));
  };

  const year = years.find((y) => y.id === yearId) || null;
  const isCurrent = !!year?.is_current;

  return (
    <AppContext.Provider value={{ years, year, yearId, setYearId, isCurrent, loadYears, settings, setSettings, loadSettings, lang, setLang, t }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
