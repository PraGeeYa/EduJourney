import { createContext, useContext, useEffect, useState } from 'react';
import api, { TOKEN_KEY } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((r) => setTeacher(r.data))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const r = await api.post('/auth/login', { email, password });
    localStorage.setItem(TOKEN_KEY, r.data.token);
    setTeacher(r.data.teacher);
  };

  // Creates the account and logs in immediately
  const register = async (data) => {
    const r = await api.post('/auth/register', data);
    localStorage.setItem(TOKEN_KEY, r.data.token);
    setTeacher(r.data.teacher);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setTeacher(null);
  };

  return <AuthContext.Provider value={{ teacher, setTeacher, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
