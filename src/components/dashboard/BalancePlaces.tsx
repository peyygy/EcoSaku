import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, Minus, Plus, Wallet } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { cardClass, inputClass, primaryButtonClass } from '@/components/ui/styles';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { createManualTransaksi } from '@/lib/finance/transactionService';
import { deleteBalancePlace, insertBalancePlaceWithOpeningTransaction, listBalancePlaceTransactions, listBalancePlaces } from '@/lib/repositories/balancePlaceRepository';
import { formatRupiah, formatTanggal, parseRupiahInput } from '@/lib/utils/format';
import type { BalancePlace, Transaksi } from '@/types';

interface BalancePlacesProps { userId: string; }
type BalanceAction = 'tambah' | 'kurangi';
const CARD_COLORS = ['bg-mint-50 text-mint-700', 'bg-sky-50 text-sky-700', 'bg-amber-50 text-amber-700', 'bg-canvas text-ink'];

export function BalancePlaces({ userId }: BalancePlacesProps) {
  const { user } = useAuth();
  const { summary, reload } = useFinance();
  const [places, setPlaces] = useState<BalancePlace[]>([]);
  const [history, setHistory] = useState<Transaksi[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [saldo, setSaldo] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [balanceAction, setBalanceAction] = useState<{ id: number; action: BalanceAction } | null>(null);
  const [deleteMode, setDeleteMode] = useState(false);
  const [amount, setAmount] = useState('');
  const [historyMonth, setHistoryMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    listBalancePlaces(userId)
      .then((items) => { if (active) setPlaces(items); })
      .catch((error: unknown) => {
        if (active) setPlaceError(error instanceof Error ? error.message : 'Tempat saldo gagal dimuat.');
      });
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    if (expandedId === null) { setHistory([]); return; }
    let active = true;
    listBalancePlaceTransactions(userId, expandedId)
      .then((items) => { if (active) setHistory(items); })
      .catch((error: unknown) => {
        if (active) setPlaceError(error instanceof Error ? error.message : 'Riwayat saldo gagal dimuat.');
      });
    return () => { active = false; };
  }, [expandedId, userId]);

  async function handlePlaceClick(id: number): Promise<void> {
    if (deleteMode) {
      try {
        await deleteBalancePlace(id);
        setPlaces((current) => current.filter((place) => place.id !== id));
        setDeleteMode(false);
        setExpandedId(null);
        setPlaceError(null);
      } catch (error) {
        setPlaceError(error instanceof Error ? error.message : 'Kartu saldo belum bisa dihapus.');
      }
      return;
    }
    setExpandedId((current) => (current === id ? null : id));
  }

  async function handleAddPlace(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmedName = name.trim();
    const openingBalance = parseRupiahInput(saldo);
    if (trimmedName.length < 2 || trimmedName.length > 30) {
      setPlaceError('Nama tempat saldo harus 2 sampai 30 karakter.');
      return;
    }
    if (openingBalance < 0) {
      setPlaceError('Saldo awal tidak boleh negatif.');
      return;
    }
    setBusy(true);
    setPlaceError(null);
    try {
      const place = await insertBalancePlaceWithOpeningTransaction({ nama: trimmedName, saldo: openingBalance });
      await reload();
      setPlaces((current) => [...current, place]); setName(''); setSaldo(''); setShowForm(false);
    } catch (error) {
      setPlaceError(error instanceof Error ? error.message : 'Tempat saldo belum bisa disimpan.');
    } finally {
      setBusy(false);
    }
  }

  async function handleBalanceChange(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!balanceAction) return;
    const change = parseRupiahInput(amount);
    const place = places.find((item) => item.id === balanceAction.id);
    if (!place) {
      setPlaceError('Tempat saldo tidak ditemukan.');
      return;
    }
    if (change <= 0) {
      setPlaceError('Masukkan nominal yang valid.');
      return;
    }
    if (balanceAction.action === 'kurangi' && change > place.saldo) {
      setPlaceError(`Saldo kartu tidak cukup. Tersedia ${formatRupiah(place.saldo)}.`);
      return;
    }
    if (!user || !summary) return;
    setBusy(true);
    setPlaceError(null);
    try {
      await createManualTransaksi(user, summary, {
        tipe: balanceAction.action === 'tambah' ? 'pemasukan' : 'pengeluaran',
        kategori: 'Penyesuaian saldo',
        jumlah: change,
        kelasDana: 'pribadi',
        keterangan: balanceAction.action === 'tambah' ? `Tambah saldo ${place.nama}` : `Kurangi saldo ${place.nama}`,
        balancePlaceId: place.id,
      });
      await reload();
      setPlaces(await listBalancePlaces(userId));
      setAmount('');
      setBalanceAction(null);
    } catch (error) {
      setPlaceError(error instanceof Error ? error.message : 'Saldo belum bisa diperbarui.');
    } finally {
      setBusy(false);
    }
  }

  const filteredHistory = history.filter((item) => item.tanggal.startsWith(historyMonth));

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-mint-700">Saldo</p><h1 className="text-xl font-bold">Tempat penyimpanan</h1></div><p className="text-right text-xs text-ink-muted">Pilih kartu untuk melihat riwayat</p></div>
      {deleteMode && <p className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">Pilih kartu dengan garis merah untuk menghapus tempat saldo.</p>}
      {placeError && <p className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">{placeError}</p>}
      <div className="grid grid-cols-2 gap-3">
        {places.map((place, index) => {
          const expanded = expandedId === place.id;
          return <div key={place.id} className={`${cardClass} ${deleteMode ? 'border-2 border-rose-400' : ''} ${expanded ? 'col-span-2' : ''} transition duration-300`}>
            <button type="button" onClick={() => void handlePlaceClick(place.id)} className="w-full text-left"><span className={`flex h-9 w-9 items-center justify-center rounded-full ${CARD_COLORS[index % CARD_COLORS.length]}`}><Wallet className="h-4 w-4" aria-hidden /></span><span className="mt-4 block truncate text-sm text-ink-muted">{place.nama}</span><span className="mt-1 block text-xl font-bold">{formatRupiah(place.saldo)}</span></button>
            {expanded && !deleteMode && <>
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3"><button type="button" onClick={() => setBalanceAction({ id: place.id, action: 'tambah' })} className="rounded-2xl bg-mint-50 px-3 py-3 text-xs font-bold text-mint-700"><ArrowUpRight className="mx-auto mb-1 h-4 w-4" />Tambah saldo</button><button type="button" onClick={() => setBalanceAction({ id: place.id, action: 'kurangi' })} className="rounded-2xl bg-rose-50 px-3 py-3 text-xs font-bold text-rose-600"><ArrowDownLeft className="mx-auto mb-1 h-4 w-4" />Kurangi saldo</button></div>
              <div className="mt-4 border-t border-gray-100 pt-3"><div className="flex items-center justify-between gap-3"><p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">Riwayat saldo</p><input type="month" value={historyMonth} onChange={(event) => setHistoryMonth(event.target.value)} className="rounded-xl border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-ink focus:border-mint-500 focus:outline-none" aria-label="Pilih bulan riwayat saldo" /></div>{filteredHistory.length === 0 ? <p className="mt-3 text-sm text-ink-muted">Belum ada transaksi pada bulan ini.</p> : <div className="mt-2 max-h-56 space-y-2 overflow-y-auto">{filteredHistory.map((item) => {
                const transferIn = item.tipe === 'mutasi' && item.toBalancePlaceId === expandedId;
                const incoming = item.tipe === 'pemasukan' || transferIn;
                const transferRoute = `${item.balancePlaceName ?? 'Tempat asal'} → ${item.toBalancePlaceName ?? 'Tempat tujuan'}`;
                const metode = item.tipe === 'mutasi' ? transferRoute : item.balancePlaceName ?? place.nama;
                return <div key={item.id} className="flex items-center justify-between gap-3 rounded-2xl bg-canvas px-3 py-2"><span className="flex min-w-0 items-center gap-2">{incoming ? <ArrowUpRight className="h-4 w-4 shrink-0 text-mint-700" /> : <ArrowDownLeft className="h-4 w-4 shrink-0 text-rose-600" />}<span className="min-w-0"><span className="block truncate text-xs font-semibold">{item.keterangan || item.kategori}</span><span className="block text-[11px] text-ink-muted">{formatTanggal(item.tanggal)} · {item.kategori} · {item.tipe === 'mutasi' ? `Mutasi: ${metode}` : `Metode: ${metode}`}</span></span></span><span className={`shrink-0 text-xs font-bold ${incoming ? 'text-mint-700' : 'text-rose-600'}`}>{incoming ? '+' : '-'}{formatRupiah(item.jumlah)}</span></div>;
              })}</div>}</div>
            </>}
          </div>;
        })}
        <div className="flex min-h-[132px] overflow-hidden rounded-card border-2 border-dashed border-gray-300 bg-white"><button type="button" onClick={() => { setDeleteMode(false); setShowForm(true); }} className="flex flex-1 flex-col items-center justify-center text-ink-muted hover:bg-mint-50 hover:text-mint-700" aria-label="Tambah tempat saldo"><Plus className="h-7 w-7" /><span className="mt-2 text-xs font-semibold">Tambah</span></button><div className="my-4 w-px bg-gray-200" /><button type="button" onClick={() => { setDeleteMode((current) => !current); setExpandedId(null); }} className={`flex flex-1 flex-col items-center justify-center ${deleteMode ? 'bg-rose-50 text-rose-600' : 'text-ink-muted hover:bg-rose-50 hover:text-rose-600'}`} aria-label="Hapus tempat saldo"><Minus className="h-7 w-7" /><span className="mt-2 text-xs font-semibold">Hapus</span></button></div>
      </div>
      {showForm && <Modal title="Tambah tempat saldo" onClose={() => setShowForm(false)}><form onSubmit={(event) => void handleAddPlace(event)} className="space-y-4"><input className={inputClass} placeholder="Nama, misalnya Bank atau Dompet" value={name} onChange={(event) => setName(event.target.value)} autoFocus /><input className={inputClass} inputMode="numeric" placeholder="Saldo awal" value={saldo} onChange={(event) => setSaldo(event.target.value)} />{placeError && <p className="text-sm text-rose-600">{placeError}</p>}<button type="submit" disabled={busy} className={primaryButtonClass}>{busy ? 'Menyimpan...' : 'Simpan tempat saldo'}</button></form></Modal>}
      {balanceAction && <Modal title={`${balanceAction.action === 'tambah' ? 'Tambah' : 'Kurangi'} saldo`} onClose={() => setBalanceAction(null)}><form onSubmit={(event) => void handleBalanceChange(event)} className="space-y-4"><p className="text-sm text-ink-muted">{places.find((item) => item.id === balanceAction.id)?.nama}</p><input className={inputClass} inputMode="numeric" placeholder="Nominal" value={amount} onChange={(event) => setAmount(event.target.value)} autoFocus />{placeError && <p className="text-sm text-rose-600">{placeError}</p>}<button type="submit" disabled={busy} className={primaryButtonClass}>{busy ? 'Memproses...' : balanceAction.action === 'tambah' ? 'Tambah saldo' : 'Kurangi saldo'}</button></form></Modal>}
    </section>
  );
}
