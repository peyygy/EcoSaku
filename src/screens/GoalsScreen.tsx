import { useState } from 'react';
import { PiggyBank } from 'lucide-react';
import { GoalCard } from '@/components/goals/GoalCard';
import { GoalFormModal } from '@/components/goals/GoalFormModal';
import { DepositModal } from '@/components/goals/DepositModal';
import { WithdrawModal } from '@/components/goals/WithdrawModal';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { removeTabungan } from '@/lib/finance/savingsService';
import type { Tabungan } from '@/types';

export function GoalsScreen() {
  const { user } = useAuth(); const { summary, loading, error, reload } = useFinance(); const [showForm, setShowForm] = useState(false); const [depositTarget, setDepositTarget] = useState<Tabungan | null>(null); const [withdrawTarget, setWithdrawTarget] = useState<Tabungan | null>(null);
  if (loading) return <p className="p-6 text-sm text-ink-muted">Memuat data...</p>;
  if (error || !summary || !user) return <p className="p-6 text-sm text-rose-600">{error ?? 'Data belum tersedia.'}</p>;
  const userId = user.id;
  async function hapus(item: Tabungan) {
    if (!window.confirm(`Hapus ${item.nama} beserta riwayat setorannya?`)) return;
    try {
      await removeTabungan(userId, item.id);
      await reload();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Tabungan belum bisa dihapus.');
    }
  }
  return <div className="mx-auto max-w-md space-y-5 px-4 pb-32 pt-8"><header className="flex items-center justify-between"><div><p className="text-sm text-ink-muted">Menabung dan mencicil</p><h1 className="text-xl font-bold">Target tabungan</h1></div><button type="button" onClick={() => setShowForm(true)} className="scale-press rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">Tambah</button></header>{summary.tabungan.length === 0 ? <div className="flex flex-col items-center gap-3 rounded-card bg-white p-10 text-center shadow-soft"><PiggyBank className="h-10 w-10 text-mint-600" /><p className="font-semibold">Belum ada tabungan</p><p className="text-sm text-ink-muted">Buat target atau tabungan fleksibel untuk mulai menyisihkan dana.</p></div> : summary.tabungan.map((item) => <GoalCard key={item.id} item={item} onDeposit={() => setDepositTarget(item)} onWithdraw={item.jenis === 'fleksibel' ? () => setWithdrawTarget(item) : undefined} onDelete={() => void hapus(item)} />)}{showForm && <GoalFormModal onClose={() => setShowForm(false)} />}{depositTarget && <DepositModal tabungan={depositTarget} onClose={() => setDepositTarget(null)} />}{withdrawTarget && <WithdrawModal tabungan={withdrawTarget} onClose={() => setWithdrawTarget(null)} />}</div>;
}
