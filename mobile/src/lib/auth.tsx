import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from './api';
import type { User } from './types';

type Session = { user: User; accessToken: string; refreshToken: string };
type AuthState = {
  user: User | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (u: User) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api.onSignedOut(() => setUser(null));
    (async () => {
      try {
        if (await api.init()) setUser((await api.get<{ user: User }>('/api/auth/me')).user);
      } catch {
        setUser(null);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const s = await api.post<Session>('/api/auth/login', { email, password });
    await api.saveSession(s);
    setUser(s.user);
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const s = await api.post<Session>('/api/auth/register', { name, email, password });
    await api.saveSession(s);
    setUser(s.user);
  }, []);

  const signOut = useCallback(async () => {
    await api.clearSession();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, signIn, signUp, signOut, setUser }), [user, ready, signIn, signUp, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
