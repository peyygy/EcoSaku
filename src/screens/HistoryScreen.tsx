import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { TransactionList } from '@/components/transactions/TransactionList';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { deleteTransaksi, deleteTransaksiByMonth, listTransaksi } from '@/lib/repositories/transactionRepository';
import type { Transaksi } from '@/types';

export function HistoryScreen({ onBack }: { onBack: () => void }) {
  const { user } = useAuth();
  const { reload } = useFinance();
  const [items, setItems] = useState<Transaksi[]>([]);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    listTransaksi(user.id).then((result) => { if (active) setItems(result); }).catch(() => { if (active) setError('Riwayat belum bisa dimuat.'); });
    return () => { active = false; };
  }, [user]);

  const filteredItems = useMemo(() => items.filter((item) => item.tanggal.startsWith(month)), [items, month]);

  async function handleDelete(item: Transaksi): Promise<void> {
    if (!user || !window.confirm('Hapus transaksi ini? Saldo tempatnya akan disesuaikan.')) return;
    try {
      await deleteTransaksi(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      await reload();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transaksi belum bisa dihapus.');
    }
  }

  async function handleDeleteMonth(): Promise<void> {
    if (!user || filteredItems.length === 0 || !window.confirm('Hapus semua transaksi pada bulan yang dipilih?')) return;
    try {
      await deleteTransaksiByMonth(month);
      setItems((current) => current.filter((item) => !item.tanggal.startsWith(month)));
      await reload();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transaksi bulan ini belum bisa dihapus.');
    }
  }

  return <div className="mx-auto max-w-md space-y-5 px-4 pb-10 pt-8"><header className="flex items-center gap-3"><button type="button" onClick={onBack} className="scale-press rounded-full bg-white p-2 shadow-soft" aria-label="Kembali"><ArrowLeft className="h-5 w-5" /></button><h1 className="text-xl font-bold">Riwayat transaksi</h1></header><div className="flex items-center justify-between gap-3 rounded-card bg-white p-3 shadow-soft"><label className="flex flex-1 items-center gap-2 text-sm font-semibold">Bulan<input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="min-w-0 rounded-xl border border-gray-200 px-2 py-1 text-xs focus:border-mint-500 focus:outline-none" /></label><button type="button" onClick={() => void handleDeleteMonth()} disabled={filteredItems.length === 0} className="flex items-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-40"><Trash2 className="h-4 w-4" />Hapus bulan</button></div>{error ? <p className="text-sm text-rose-600">{error}</p> : <TransactionList items={filteredItems} onDelete={(item) => void handleDelete(item)} />}</div>;
}
