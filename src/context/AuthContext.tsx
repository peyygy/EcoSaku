import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useEffect } from 'react';
import { loginAccount, registerAccount, restoreAccount, type LoginInput, type RegisterInput } from '@/lib/auth/authService';
import { getSupabase } from '@/lib/db/client';
import { updateAnggaranMingguan } from '@/lib/repositories/userRepository';
import type { UserAccount } from '@/types';

type AuthStatus = 'loading' | 'guest' | 'authenticated' | 'error';

interface AuthContextValue {
  status: AuthStatus;
  error: string | null;
  user: UserAccount | null;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  setAnggaranMingguan: (anggaran: number) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<UserAccount | null>(null);

  useEffect(() => {
    let active = true;
    let request = 0;
    const loadAccount = async () => {
      const currentRequest = ++request;
      try {
        const account = await restoreAccount();
        if (!active || currentRequest !== request) return;
        setUser(account);
        setStatus(account ? 'authenticated' : 'guest');
        setError(null);
      } catch (err) {
        if (!active || currentRequest !== request) return;
        setError(err instanceof Error ? err.message : 'Sesi Supabase gagal dimuat.');
        setStatus('error');
      }
    };

    try {
      const { data: { subscription } } = getSupabase().auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        if (!session) {
          request += 1;
          setUser(null);
          setError(null);
          setStatus('guest');
          return;
        }
        setStatus('loading');
        window.setTimeout(() => { if (active) void loadAccount(); }, 0);
      });
      void loadAccount();
      return () => {
        active = false;
        subscription.unsubscribe();
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Supabase belum siap.');
      setStatus('error');
      return () => { active = false; };
    }
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const account = await loginAccount(input);
    setUser(account);
    setError(null);
    setStatus('authenticated');
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const account = await registerAccount(input);
    setUser(account);
    setError(null);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    const { error: signOutError } = await getSupabase().auth.signOut();
    if (signOutError) throw new Error(signOutError.message);
    setUser(null);
    setStatus('guest');
  }, []);

  const setAnggaranMingguan = useCallback(
    async (anggaran: number) => {
      if (!user) throw new Error('Sesi berakhir. Silakan masuk kembali.');
      await updateAnggaranMingguan(user.id, anggaran);
      setUser((current) => current ? { ...current, anggaranMingguan: anggaran } : current);
    },
    [user]
  );

  const value = useMemo(
    () => ({ status, error, user, login, register, logout, setAnggaranMingguan }),
    [status, error, user, login, register, logout, setAnggaranMingguan]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  return context;
}
