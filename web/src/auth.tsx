import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from './api';
import type { Employee, SessionUser } from './types';

interface AuthState {
  user: SessionUser | null;
  employee: Employee | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(!!tokenStore.get());

  const logout = useCallback(() => { tokenStore.clear(); setUser(null); setEmployee(null); }, []);
  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  useEffect(() => {
    if (!tokenStore.get()) return;
    api<{ user: SessionUser; employee: Employee }>('/me')
      .then((r) => { setUser(r.user); setEmployee(r.employee); })
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    // Signing in is safe to repeat, so it may wait for a sleeping server like a GET does.
    const r = await api<{ accessToken: string; user: SessionUser; employee: Employee }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }), retry: true });
    tokenStore.set(r.accessToken);
    setUser(r.user); setEmployee(r.employee);
  }, []);

  const value = useMemo(() => ({ user, employee, loading, login, logout }), [user, employee, loading, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
};
