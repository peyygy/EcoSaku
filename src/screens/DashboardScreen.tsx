import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { BalanceCard, type BalanceAction } from '@/components/dashboard/BalanceCard';
import { AnalyticsCharts } from '@/components/dashboard/AnalyticsCharts';
import { AlertList } from '@/components/dashboard/AlertList';
import { GoalCard } from '@/components/goals/GoalCard';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { cardClass } from '@/components/ui/styles';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { buildFinanceAlerts, sendDailySystemAlerts } from '@/lib/notifications/alerts';
import { formatRupiah } from '@/lib/utils/format';
import { listTransaksi } from '@/lib/repositories/transactionRepository';
import { downloadMonthlyBudgetCsv } from '@/lib/exports/budgetCsv';
import type { TipeTransaksi, Transaksi } from '@/types';

interface DashboardScreenProps {
  onOpenHistory: () => void;
  onOpenEWallet: () => void;
}

export function DashboardScreen({ onOpenHistory, onOpenEWallet }: DashboardScreenProps) {
  const { user } = useAuth();
  const { summary, loading, error } = useFinance();
  const [modalTipe, setModalTipe] = useState<TipeTransaksi | null>(null);
  const [transaksi, setTransaksi] = useState<Transaksi[]>([]);
  const [transaksiError, setTransaksiError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let aktif = true;
    listTransaksi(user.id).then((items) => {
      if (aktif) {
        setTransaksi(items);
        setTransaksiError(null);
      }
    }).catch((err: unknown) => {
      if (aktif) setTransaksiError(err instanceof Error ? err.message : 'Riwayat transaksi gagal dimuat.');
    });
    return () => {
      aktif = false;
    };
  }, [user, summary]);

  const alerts = useMemo(() => (summary ? buildFinanceAlerts(summary) : []), [summary]);

  useEffect(() => {
    sendDailySystemAlerts(alerts);
  }, [alerts]);

  if (loading) return <p className="p-6 text-sm text-ink-muted">Memuat data...</p>;
  if (error || !summary) return <p className="p-6 text-sm text-rose-600">{error ?? 'Data belum tersedia.'}</p>;

  function handleAction(action: BalanceAction) {
    if (action === 'topup') onOpenEWallet();
    else if (action === 'history') onOpenHistory();
    else setModalTipe('pengeluaran');
  }

  return (
    <div className="mx-auto max-w-md space-y-5 px-4 pb-32 pt-8">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-ink-muted">Halo, {user?.nama}</p>
          <h1 className="text-xl font-bold">Ringkasan keuangan</h1>
        </div>
        <img src="/images/ecosaku_logo.jpg" alt="Logo EcoSaku" className="h-11 w-11 rounded-2xl object-cover shadow-soft" />
      </header>

      <BalanceCard summary={summary} onAction={handleAction} />

      <button
        type="button"
        onClick={() => downloadMonthlyBudgetCsv(summary, transaksi)}
        className="scale-press flex w-full items-center justify-center gap-2 rounded-card border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-ink shadow-soft transition hover:border-ink"
      >
        <Download className="h-4 w-4" aria-hidden />
        Unduh ringkasan bulan ini (CSV)
      </button>

      <AlertList alerts={alerts} />

      {transaksiError && <p className="text-sm text-rose-600">{transaksiError}</p>}
      <AnalyticsCharts transaksi={transaksi} />

      <section className="grid grid-cols-2 gap-3">
        <div className={cardClass}>
          <p className="text-xs text-ink-muted">Uang siap pakai</p>
          <p className="mt-1 font-bold">{formatRupiah(summary.uangSiapPakai)}</p>
        </div>
        <div className={cardClass}>
          <p className="text-xs text-ink-muted">Dana terkunci</p>
          <p className="mt-1 font-bold">{formatRupiah(summary.danaTerkunci)}</p>
        </div>
        <div className={cardClass}>
          <p className="text-xs text-ink-muted">Sisa anggaran minggu ini</p>
          <p className={`mt-1 font-bold ${summary.sisaAnggaranMinggu < 0 ? 'text-rose-600' : ''}`}>
            {formatRupiah(summary.sisaAnggaranMinggu)}
          </p>
        </div>
        <div className={`${cardClass} ${summary.sisaAnggaranBulan < 0 ? 'border border-rose-200 bg-rose-50' : ''}`}>
          <p className="text-xs text-ink-muted">Sisa anggaran bulan ini</p>
          <p className={`mt-1 font-bold ${summary.sisaAnggaranBulan < 0 ? 'text-rose-600' : ''}`}>
            {formatRupiah(summary.sisaAnggaranBulan)}
          </p>
        </div>
        <div className={cardClass}>
          <p className="text-xs text-ink-muted">Titipan dan modal</p>
          <p className="mt-1 font-bold">{formatRupiah(summary.danaTitipan + summary.danaModalBisnis)}</p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Target tabungan</h2>
        {summary.tabungan.length === 0 ? (
          <p className="text-sm text-ink-muted">Belum ada target. Buka menu Target untuk membuat.</p>
        ) : (
          summary.tabungan.map((item) => <GoalCard key={item.id} item={item} />)
        )}
      </section>

      {modalTipe && <TransactionModal initialTipe={modalTipe} onClose={() => setModalTipe(null)} />}
    </div>
  );
}
