import axios from 'axios';
import { tr } from '../context/LangContext';

export const TOKEN_KEY = 'edujourney_token';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.includes('/auth/')) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Server messages are translated when a Sinhala version exists
export const errMsg = (e) => {
  if (e?.message === 'Network Error') return tr('Cannot reach the server. Is it running?');
  const m = e?.response?.data?.message || 'Something went wrong';
  let x = m.match(/^Invalid value for "(.+)"$/);
  if (x) return tr('Invalid value for "{f}"', { f: x[1] });
  x = m.match(/^Mark (\S+) is not valid \(must be 0–(\d+)\)$/);
  if (x) return tr('Mark {m} is not valid (must be 0–{x})', { m: x[1], x: x[2] });
  x = m.match(/^Not found: /);
  if (x) return tr('Not found');
  return tr(m);
};

// Private file URL (photos, certificates)
export const fileUrl = (name) => (name ? `/api/files/${name}?token=${localStorage.getItem(TOKEN_KEY)}` : null);

// Download an authenticated file (Excel, backup)
export async function download(url, filename, params) {
  const res = await api.get(url, { params, responseType: 'blob' });
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

// Open an authenticated PDF in a new tab
export async function openPdf(url, params) {
  const win = window.open('', '_blank');
  const res = await api.get(url, { params, responseType: 'blob' });
  const href = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
  if (win) win.location.href = href;
  else window.location.href = href;
}

export default api;
