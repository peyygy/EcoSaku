import { useEffect, useState, type FormEvent } from 'react';
import { Check, ChevronDown, Plus, Trash2, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { cardClass, inputClass, primaryButtonClass } from '@/components/ui/styles';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { createManualTransaksi } from '@/lib/finance/transactionService';
import { KATEGORI_BY_TIPE, KELAS_LABEL, KELAS_PILIHAN } from '@/lib/finance/categories';
import { listBalancePlaces } from '@/lib/repositories/balancePlaceRepository';
import { addCustomCategory, deleteCustomCategory, listCustomCategories, type CustomCategory } from '@/lib/repositories/categoryRepository';
import { formatRupiah, parseRupiahInput } from '@/lib/utils/format';
import type { BalancePlace, KelasDana, TipeTransaksi } from '@/types';

const TIPE_ITEMS: { id: TipeTransaksi; label: string }[] = [
  { id: 'pemasukan', label: 'Pemasukan' },
  { id: 'pengeluaran', label: 'Pengeluaran' },
  { id: 'mutasi', label: 'Mutasi' },
];

interface CategoryItem { id: string; label: string; customId?: number; }

export function TransactionModal({ initialTipe, onClose }: { initialTipe: TipeTransaksi; onClose: () => void }) {
  const { user } = useAuth();
  const { summary, reload } = useFinance();
  const [tipe, setTipe] = useState<TipeTransaksi>(initialTipe);
  const [kategori, setKategori] = useState<string>(KATEGORI_BY_TIPE[initialTipe][0]);
  const [kelas, setKelas] = useState<KelasDana>('pribadi');
  const [jumlah, setJumlah] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [places, setPlaces] = useState<BalancePlace[]>([]);
  const [balancePlaceId, setBalancePlaceId] = useState<number | null>(null);
  const [toBalancePlaceId, setToBalancePlaceId] = useState<number | null>(null);
  const [customCats, setCustomCats] = useState<CustomCategory[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    void listBalancePlaces(user.id).then((items) => {
      setPlaces(items);
      setBalancePlaceId(items[0]?.id ?? null);
      setToBalancePlaceId(items[1]?.id ?? null);
    });
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void listCustomCategories(user.id, tipe).then(setCustomCats);
  }, [user, tipe]);

  const allCategories: CategoryItem[] = [
    ...KATEGORI_BY_TIPE[tipe].map((label) => ({ id: `default:${label}`, label })),
    ...customCats.map((cat) => ({ id: `custom:${cat.id}`, label: cat.nama, customId: cat.id })),
  ];

  const useDropdown = allCategories.length > 3;
  const kelasOptions = tipe === 'mutasi' ? [] : KELAS_PILIHAN[tipe];

  function pilihTipe(next: TipeTransaksi) {
    setTipe(next);
    setKategori(KATEGORI_BY_TIPE[next][0]);
    setKelas('pribadi');
    if (next === 'mutasi') {
      const sourceId = balancePlaceId ?? places[0]?.id ?? null;
      setBalancePlaceId(sourceId);
      setToBalancePlaceId(places.find((place) => place.id !== sourceId)?.id ?? null);
    } else {
      setToBalancePlaceId(null);
    }
    setError(null);
    setDropdownOpen(false);
    setShowAddCat(false);
  }

  async function handleAddCategory() {
    if (!user) return;
    try {
      const cat = await addCustomCategory(user.id, tipe, newCatName);
      setCustomCats((prev) => [...prev, cat]);
      setKategori(cat.nama);
      setNewCatName('');
      setShowAddCat(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah kategori.');
    }
  }

  async function handleDeleteCategory(customId: number, label: string) {
    if (!user) return;
    if (!window.confirm(`Hapus kategori "${label}"?`)) return;
    await deleteCustomCategory(user.id, customId);
    setCustomCats((prev) => prev.filter((c) => c.id !== customId));
    if (kategori === label) setKategori(KATEGORI_BY_TIPE[tipe][0]);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!user || !summary) return;
    setError(null);
    setBusy(true);
    try {
      await createManualTransaksi(user, summary, {
        tipe,
        kategori,
        jumlah: parseRupiahInput(jumlah),
        kelasDana: tipe === 'mutasi' ? 'mutasi_internal' : kelas,
        keterangan,
        balancePlaceId,
        toBalancePlaceId: tipe === 'mutasi' ? toBalancePlaceId : null,
      });
      await reload();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Catat transaksi" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-1 rounded-full bg-canvas p-1">
          {TIPE_ITEMS.map((item) => (
            <button key={item.id} type="button" onClick={() => pilihTipe(item.id)} className={`rounded-full py-2 text-xs font-semibold transition ${tipe === item.id ? 'bg-ink text-white shadow-soft' : 'text-ink-muted'}`}>{item.label}</button>
          ))}
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-ink-muted">Kategori</span>
          {!useDropdown ? (
            <div className="flex flex-wrap gap-2">
              {allCategories.map((cat) => (
                <button key={cat.id} type="button" onClick={() => setKategori(cat.label)} className={`flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold transition ${kategori === cat.label ? 'bg-ink text-white shadow-soft' : 'bg-canvas text-ink hover:bg-gray-200'}`}>
                  {cat.label}
                  {cat.customId && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => { e.stopPropagation(); void handleDeleteCategory(cat.customId!, cat.label); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); void handleDeleteCategory(cat.customId!, cat.label); } }}
                      className="ml-1 rounded-full p-0.5 hover:bg-rose-100 hover:text-rose-600"
                    >
                      <X className="h-3 w-3" />
                    </span>
                  )}
                </button>
              ))}
              <button type="button" onClick={() => setShowAddCat(true)} className="flex items-center gap-1 rounded-full border border-dashed border-gray-300 px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-ink hover:text-ink">
                <Plus className="h-3 w-3" />Tambah
              </button>
            </div>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-sm font-medium transition ${dropdownOpen ? 'border-ink ring-1 ring-ink' : 'border-gray-200 hover:border-gray-300'} bg-white`}
              >
                <span className={kategori ? 'text-ink' : 'text-ink-muted'}>{kategori || 'Pilih kategori'}</span>
                <ChevronDown className={`h-4 w-4 text-ink-muted transition ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {dropdownOpen && (
                <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-float">
                  {allCategories.map((cat) => (
                    <div key={cat.id} className="flex items-center justify-between px-3 py-2 hover:bg-canvas">
                      <button type="button" onClick={() => { setKategori(cat.label); setDropdownOpen(false); }} className="flex flex-1 items-center gap-2 text-left text-sm">
                        {kategori === cat.label && <Check className="h-3.5 w-3.5 text-mint-600" />}
                        <span className={kategori === cat.label ? 'font-semibold text-ink' : 'text-ink'}>{cat.label}</span>
                      </button>
                      {cat.customId && (
                        <button type="button" onClick={() => void handleDeleteCategory(cat.customId!, cat.label)} className="rounded-full p-1.5 text-ink-muted transition hover:bg-rose-50 hover:text-rose-600" aria-label={`Hapus ${cat.label}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button type="button" onClick={() => { setShowAddCat(true); setDropdownOpen(false); }} className="flex w-full items-center gap-2 border-t border-gray-100 px-3 py-2.5 text-sm font-semibold text-mint-700 hover:bg-mint-50">
                    <Plus className="h-4 w-4" />Tambah kategori baru
                  </button>
                </div>
              )}
            </div>
          )}
          {showAddCat && (
            <div className="flex items-center gap-2 pt-1">
              <input
                className={`${inputClass} flex-1`}
                placeholder="Nama kategori baru"
                maxLength={30}
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                autoFocus
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void handleAddCategory(); } }}
              />
              <button type="button" onClick={() => void handleAddCategory()} className="scale-press rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-white">Simpan</button>
              <button type="button" onClick={() => { setShowAddCat(false); setNewCatName(''); }} className="rounded-full p-2.5 text-ink-muted hover:bg-canvas"><X className="h-4 w-4" /></button>
            </div>
          )}
        </div>

        {tipe === 'mutasi' ? (
          <>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-muted">Dari tempat saldo</span>
              <select
                className={inputClass}
                value={balancePlaceId ?? ''}
                onChange={(event) => {
                  const sourceId = Number(event.target.value);
                  setBalancePlaceId(sourceId);
                  if (sourceId === toBalancePlaceId) {
                    setToBalancePlaceId(places.find((place) => place.id !== sourceId)?.id ?? null);
                  }
                }}
              >
                {places.map((place) => <option key={place.id} value={place.id}>{place.nama} — {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(place.saldo)}</option>)}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-muted">Ke tempat saldo</span>
              <select className={inputClass} value={toBalancePlaceId ?? ''} onChange={(event) => setToBalancePlaceId(Number(event.target.value))}>
                <option value="">Pilih tempat tujuan</option>
                {places.filter((place) => place.id !== balancePlaceId).map((place) => <option key={place.id} value={place.id}>{place.nama} — {formatRupiah(place.saldo)}</option>)}
              </select>
            </label>
            {places.length < 2 && <p className="text-xs text-rose-600">Buat minimal dua tempat saldo untuk mencatat mutasi.</p>}
          </>
        ) : places.length > 0 && (
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-muted">Tempat saldo</span>
            <select className={inputClass} value={balancePlaceId ?? ''} onChange={(e) => setBalancePlaceId(Number(e.target.value))}>
              {places.map((place) => <option key={place.id} value={place.id}>{place.nama} — {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(place.saldo)}</option>)}
            </select>
          </label>
        )}

        {kelasOptions.length > 0 && (
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-muted">Klasifikasi dana</span>
            <select className={inputClass} value={kelas} onChange={(e) => setKelas(e.target.value as KelasDana)}>
              {kelasOptions.map((item) => <option key={item} value={item}>{KELAS_LABEL[item]}</option>)}
            </select>
          </label>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-ink-muted">Jumlah (Rp)</span>
          <input className={inputClass} inputMode="numeric" placeholder="Contoh: 25000" value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-ink-muted">Keterangan (opsional)</span>
          <input className={inputClass} maxLength={120} placeholder="Contoh: Makan siang di kantin" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
        </label>

        {tipe === 'mutasi' && <p className={`${cardClass} !p-4 text-xs text-ink-muted`}>Saldo tempat asal akan berkurang dan saldo tempat tujuan bertambah. Total saldo tidak berubah.</p>}
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button type="submit" disabled={busy} className={primaryButtonClass}>{busy ? 'Menyimpan...' : 'Simpan transaksi'}</button>
      </form>
    </Modal>
  );
}
