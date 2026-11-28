import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadFinanceSummary } from '@/lib/finance/summary';
import type { FinanceSummary, UserAccount } from '@/types';

interface FinanceContextValue {
  summary: FinanceSummary | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ user, children }: { user: UserAccount; children: ReactNode }) {
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setSummary(await loadFinanceSummary(user));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Data keuangan belum bisa dimuat.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const value = useMemo(() => ({ summary, loading, error, reload }), [summary, loading, error, reload]);

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance harus digunakan di dalam FinanceProvider.');
  }
  return context;
}
