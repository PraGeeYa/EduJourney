import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import { getLang } from '../context/LangContext';

// Loads data from the API; reloads when url or params change
export default function useFetch(url, params = {}, { skip = false } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!skip);
  const key = JSON.stringify(params);

  const reload = useCallback(async () => {
    if (skip || !url) return;
    setLoading(true);
    try {
      const r = await api.get(url, { params: JSON.parse(key) });
      setData(r.data);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [url, key, skip]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, loading, reload };
}

export const today = () => new Date().toLocaleDateString('en-CA');
export const locale = () => (getLang() === 'si' ? 'si-LK' : 'en-GB');

// Sinhala month and day names (not every browser has them built in)
const SI_MONTHS = ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'];
const SI_DAYS = ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'];
const toDate = (d) => (d instanceof Date ? d : new Date(d + (d.length === 10 ? 'T00:00:00' : '')));

// 16 Dec 2026  /  2026 දෙසැම්බර් 16
export const fmtDate = (d) => {
  if (!d) return '-';
  const x = toDate(d);
  if (getLang() === 'si') return `${x.getFullYear()} ${SI_MONTHS[x.getMonth()]} ${x.getDate()}`;
  return x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
// Wednesday 16 December  /  දෙසැම්බර් 16 බදාදා
export const fmtDayLong = (d) => {
  const x = toDate(d);
  if (getLang() === 'si') return `${SI_MONTHS[x.getMonth()]} ${x.getDate()} ${SI_DAYS[x.getDay()]}`;
  return x.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
};
export const monthShort = (d) => (getLang() === 'si' ? SI_MONTHS[toDate(d).getMonth()] : toDate(d).toLocaleDateString('en-GB', { month: 'short' }));
export const fmtDateTime = (d) => {
  const x = toDate(d);
  return `${fmtDate(x)} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
};
