import { useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';
import { BottomNav, type NavTab } from '@/components/layout/BottomNav';
import { AuthScreen } from '@/screens/AuthScreen';
import { AccountScreen } from '@/screens/AccountScreen';
import { BalancePlacesScreen } from '@/screens/BalancePlacesScreen';
import { DashboardScreen } from '@/screens/DashboardScreen';
import { EWalletScreen } from '@/screens/EWalletScreen';
import { GoalsScreen } from '@/screens/GoalsScreen';
import { HistoryScreen } from '@/screens/HistoryScreen';
import { ManagementScreen } from '@/screens/ManagementScreen';

type Tab = NavTab | 'riwayat';

function AppShell() {
  const [tab, setTab] = useState<Tab>('beranda');
  const { reload } = useFinance();

  return (
    <>
      {tab === 'beranda' && <DashboardScreen onOpenHistory={() => setTab('riwayat')} onOpenEWallet={() => setTab('ewallet')} />}
      {tab === 'saldo' && <BalancePlacesScreen />}
      {tab === 'target' && <GoalsScreen />}
      {tab === 'ewallet' && <EWalletScreen />}
      {tab === 'akun' && <AccountScreen />}
      {tab === 'fitur' && <ManagementScreen />}
      {tab === 'riwayat' && <HistoryScreen onBack={() => setTab('beranda')} />}
      {tab !== 'riwayat' && <BottomNav active={tab} onChange={(next) => { setTab(next); void reload(); }} />}
    </>
  );
}

function AppGate() {
  const { status, error, user } = useAuth();
  if (status === 'loading') return <p className="p-6 text-sm text-ink-muted">Memuat EcoSaku...</p>;
  if (status === 'error') return <p className="m-6 rounded-card bg-white p-5 text-sm text-rose-600 shadow-soft">{error}</p>;
  if (status === 'guest' || !user) return <AuthScreen />;
  return (
    <FinanceProvider user={user}>
      <AppShell />
    </FinanceProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppGate />
    </AuthProvider>
  );
}

export default App;
