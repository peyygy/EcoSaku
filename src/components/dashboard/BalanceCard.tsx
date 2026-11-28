import { ArrowLeftRight, History, Plus, Wallet } from 'lucide-react';
import { formatRupiah } from '@/lib/utils/format';
import type { FinanceSummary } from '@/types';

export type BalanceAction = 'topup' | 'transaksi' | 'history';

const ACTIONS: { id: BalanceAction; label: string; icon: typeof Plus }[] = [
  { id: 'topup', label: 'Top-up', icon: Plus },
  { id: 'transaksi', label: 'Transaksi', icon: ArrowLeftRight },
  { id: 'history', label: 'Riwayat', icon: History },
];

export function BalanceCard({ summary, onAction }: { summary: FinanceSummary; onAction: (action: BalanceAction) => void }) {
  return (
    <div className="fade-up rounded-card bg-ink p-6 text-white shadow-float">
      <p className="flex items-center gap-2 text-sm text-white/70">
        <Wallet className="h-4 w-4" aria-hidden /> Saldo terkini
      </p>
      <p className="mt-2 text-3xl font-bold text-white">{formatRupiah(summary.saldo)}</p>

      <div className="mt-6 grid grid-cols-3 gap-2">
        {ACTIONS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => onAction(id)} className="scale-press flex flex-col items-center gap-2">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-ink shadow-soft transition hover:bg-mint-100">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="text-xs font-medium text-white/80">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
