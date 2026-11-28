import { ArrowDownLeft, ArrowUpRight, Trash2 } from 'lucide-react';
import { formatRupiah, formatTanggal } from '@/lib/utils/format';
import { KELAS_LABEL } from '@/lib/finance/categories';
import type { Transaksi } from '@/types';

interface TransactionListProps { items: Transaksi[]; onDelete: (item: Transaksi) => void; }

export function TransactionList({ items, onDelete }: TransactionListProps) {
  if (items.length === 0) return <p className="py-8 text-center text-sm text-ink-muted">Belum ada transaksi pada bulan ini.</p>;
  return <ul className="space-y-2">{items.map((item) => {
    const mutasi = item.tipe === 'mutasi';
    const masuk = item.tipe === 'pemasukan';
    const Icon = masuk ? ArrowDownLeft : ArrowUpRight;
    const nominal = mutasi ? formatRupiah(item.jumlah) : `${masuk ? '+' : '-'}${formatRupiah(item.jumlah)}`;
    const metode = mutasi
      ? `${item.balancePlaceName ?? 'Tempat asal'} → ${item.toBalancePlaceName ?? 'Tempat tujuan'}`
      : item.balancePlaceName ?? 'Umum';
    return <li key={item.id} className="flex items-center gap-3 rounded-card bg-white p-4 shadow-soft"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${masuk ? 'bg-mint-50 text-mint-700' : mutasi ? 'bg-canvas text-ink' : 'bg-rose-50 text-rose-600'}`}><Icon className="h-4 w-4" aria-hidden /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.kategori}</p><p className="truncate text-xs text-ink-muted">{formatTanggal(item.tanggal)} · {mutasi ? 'Mutasi' : 'Metode'}: {metode} · {KELAS_LABEL[item.kelasDana]}{item.keterangan ? ` · ${item.keterangan}` : ''}</p></div><p className={`text-sm font-semibold ${masuk ? 'text-mint-700' : 'text-ink'}`}>{nominal}</p><button type="button" onClick={() => onDelete(item)} className="rounded-full p-2 text-ink-muted transition hover:bg-rose-50 hover:text-rose-600" aria-label="Hapus transaksi"><Trash2 className="h-4 w-4" /></button></li>;
  })}</ul>;
}
