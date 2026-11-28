import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { BellRing, Calculator, FileText, Landmark, Plus, Trash2, WalletCards } from 'lucide-react';
import { cardClass, inputClass, primaryButtonClass } from '@/components/ui/styles';
import { useAuth } from '@/context/AuthContext';
import { KATEGORI_PENGELUARAN } from '@/lib/finance/categories';
import { listTransaksi } from '@/lib/repositories/transactionRepository';
import {
  deleteBill, deleteDebt, deleteNote, listBills, listCategoryBudgets, listCurrencies, listDebts, listNotes,
  saveBill, saveCategoryBudget, saveCurrency, saveDebt, saveNote, settleDebt, setBillPaid,
} from '@/lib/repositories/featureRepository';
import { formatRupiah, parseRupiahInput } from '@/lib/utils/format';
import type { BillReminder, CategoryBudget, CurrencyAccount, DebtRecord, FinancialNote, Transaksi } from '@/types';

type FeatureTab = 'budget' | 'tagihan' | 'laporan' | 'mata-uang' | 'catatan' | 'utang';

export function ManagementScreen() {
  const { user } = useAuth();
  const [tab, setTab] = useState<FeatureTab>('budget');
  if (!user) return null;
  return (
    <div className="mx-auto max-w-md space-y-5 px-4 pb-32 pt-8">
      <header><p className="text-sm text-ink-muted">Semua fitur finansial</p><h1 className="text-xl font-bold">Kelola keuangan</h1></header>
      <div className="grid grid-cols-3 gap-2">
        {([
          ['budget', 'Budget'], ['tagihan', 'Tagihan'], ['laporan', 'Laporan'],
          ['mata-uang', 'Mata uang'], ['catatan', 'FinNotes'], ['utang', 'Utang'],
        ] as [FeatureTab, string][]).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`rounded-2xl py-2.5 text-xs font-semibold ${tab === id ? 'bg-ink text-white' : 'bg-white text-ink shadow-soft'}`}>{label}</button>
        ))}
      </div>
      {tab === 'budget' && <BudgetPanel userId={user.id} />}
      {tab === 'tagihan' && <BillsPanel userId={user.id} />}
      {tab === 'laporan' && <ReportsPanel userId={user.id} />}
      {tab === 'mata-uang' && <CurrencyPanel userId={user.id} />}
      {tab === 'catatan' && <NotesPanel userId={user.id} />}
      {tab === 'utang' && <DebtsPanel userId={user.id} />}
    </div>
  );
}

function BudgetPanel({ userId }: { userId: string }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [budgets, setBudgets] = useState<CategoryBudget[]>([]);
  const [transactions, setTransactions] = useState<Transaksi[]>([]);
  const [category, setCategory] = useState('Makan');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void Promise.all([listCategoryBudgets(userId, month), listTransaksi(userId, 'pengeluaran')])
      .then(([items, tx]) => { setBudgets(items); setTransactions(tx); setError(null); })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Data budget gagal dimuat.'));
  }, [userId, month]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    const nominal = parseRupiahInput(amount);
    if (nominal <= 0) { setError('Nominal budget harus lebih dari nol.'); return; }
    try {
      await saveCategoryBudget(userId, category, nominal, month);
      setBudgets(await listCategoryBudgets(userId, month)); setAmount(''); setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Budget gagal disimpan.');
    }
  }
  return (
    <div className="space-y-3">
      <form onSubmit={submit} className={`${cardClass} space-y-3`}>
        <div className="flex items-center gap-2"><WalletCards className="h-5 w-5 text-mint-700" /><h2 className="font-semibold">Budget per kategori</h2></div>
        <input type="month" className={inputClass} value={month} onChange={(e) => setMonth(e.target.value)} />
        <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>{KATEGORI_PENGELUARAN.map((name) => <option key={name}>{name}</option>)}</select>
        <input className={inputClass} inputMode="numeric" placeholder="Limit bulanan (Rp)" value={amount} onChange={(e) => setAmount(e.target.value)} />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button className={primaryButtonClass}>Simpan budget</button>
      </form>
      {budgets.map((budget) => {
        const spent = transactions.filter((tx) => tx.tanggal.startsWith(month) && tx.kategori === budget.kategori).reduce((sum, tx) => sum + tx.jumlah, 0);
        const percent = Math.min(100, Math.round((spent / budget.nominal) * 100));
        return <div key={budget.id} className={`${cardClass} space-y-3`}><div className="flex justify-between"><div><p className="font-semibold">{budget.kategori}</p><p className="text-xs text-ink-muted">{formatRupiah(spent)} dari {formatRupiah(budget.nominal)}</p></div><p className={`text-sm font-bold ${spent > budget.nominal ? 'text-rose-600' : 'text-mint-700'}`}>{percent}%</p></div><div className="h-2 rounded-full bg-canvas"><div className={`h-full rounded-full ${spent > budget.nominal ? 'bg-rose-500' : 'bg-mint-500'}`} style={{ width: `${percent}%` }} /></div></div>;
      })}
    </div>
  );
}

function BillsPanel({ userId }: { userId: string }) {
  const [items, setItems] = useState<BillReminder[]>([]);
  const [nama, setNama] = useState('');
  const [nominal, setNominal] = useState('');
  const [due, setDue] = useState('');
  const [frequency, setFrequency] = useState<BillReminder['frekuensi']>('bulanan');
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void listBills(userId).then(setItems).catch((err: unknown) => setError(err instanceof Error ? err.message : 'Tagihan gagal dimuat.'));
  }, [userId]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    const jumlah = parseRupiahInput(nominal);
    if (nama.trim().length < 2 || !due || jumlah <= 0) { setError('Lengkapi nama, tanggal, dan nominal tagihan.'); return; }
    try {
      await saveBill(userId, nama.trim(), jumlah, due, frequency);
      setItems(await listBills(userId)); setNama(''); setNominal(''); setDue(''); setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tagihan gagal disimpan.');
    }
  }
  async function toggle(item: BillReminder) {
    try {
      await setBillPaid(userId, item.id, !item.lunas); setItems(await listBills(userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status tagihan gagal diperbarui.');
    }
  }
  return (
    <div className="space-y-3">
      <form onSubmit={submit} className={`${cardClass} space-y-3`}>
        <div className="flex items-center gap-2"><BellRing className="h-5 w-5 text-amber-600" /><h2 className="font-semibold">Tagihan & langganan</h2></div>
        <input className={inputClass} placeholder="Nama tagihan" value={nama} onChange={(e) => setNama(e.target.value)} />
        <input className={inputClass} inputMode="numeric" placeholder="Nominal (Rp)" value={nominal} onChange={(e) => setNominal(e.target.value)} />
        <input type="date" className={inputClass} value={due} onChange={(e) => setDue(e.target.value)} />
        <select className={inputClass} value={frequency} onChange={(e) => setFrequency(e.target.value as BillReminder['frekuensi'])}><option value="mingguan">Mingguan</option><option value="bulanan">Bulanan</option><option value="sekali">Sekali</option></select>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button className={primaryButtonClass}><Plus className="mr-2 inline h-4 w-4" />Tambah tagihan</button>
      </form>
      {items.map((item) => (
        <div key={item.id} className={`${cardClass} flex items-center justify-between gap-3`}>
          <button type="button" onClick={() => void toggle(item)} className="min-w-0 text-left">
            <p className={`font-semibold ${item.lunas ? 'line-through text-ink-muted' : ''}`}>{item.nama}</p>
            <p className="text-xs text-ink-muted">Jatuh tempo {item.jatuhTempo} · {item.frekuensi}</p>
          </button>
          <div className="flex items-center gap-2"><p className="text-sm font-bold">{formatRupiah(item.nominal)}</p><button type="button" onClick={async () => { try { await deleteBill(userId, item.id); setItems(await listBills(userId)); } catch (err) { setError(err instanceof Error ? err.message : 'Tagihan gagal dihapus.'); } }} className="rounded-full p-2 text-ink-muted hover:bg-rose-50 hover:text-rose-600" aria-label={`Hapus ${item.nama}`}><Trash2 className="h-4 w-4" /></button></div>
        </div>
      ))}
    </div>
  );
}

function ReportsPanel({ userId }: { userId: string }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [items, setItems] = useState<Transaksi[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void listTransaksi(userId)
      .then((rows) => { setItems(rows); setError(null); })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Laporan gagal dimuat.'));
  }, [userId]);
  const filtered = useMemo(() => items.filter((item) => item.tanggal.startsWith(month)), [items, month]);
  const income = filtered.filter((item) => item.tipe === 'pemasukan').reduce((sum, item) => sum + item.jumlah, 0);
  const expense = filtered.filter((item) => item.tipe === 'pengeluaran').reduce((sum, item) => sum + item.jumlah, 0);
  const categories = useMemo(() => {
    const map = new Map<string, number>();
    filtered.filter((item) => item.tipe === 'pengeluaran').forEach((item) => map.set(item.kategori, (map.get(item.kategori) ?? 0) + item.jumlah));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [filtered]);
  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <div className={`${cardClass} space-y-3`}><div className="flex items-center gap-2"><Calculator className="h-5 w-5 text-mint-700" /><h2 className="font-semibold">Laporan keuangan</h2></div><input type="month" className={inputClass} value={month} onChange={(e) => setMonth(e.target.value)} /></div>
      <div className="grid grid-cols-2 gap-3"><div className={cardClass}><p className="text-xs text-ink-muted">Pemasukan</p><p className="mt-1 font-bold text-mint-700">{formatRupiah(income)}</p></div><div className={cardClass}><p className="text-xs text-ink-muted">Pengeluaran</p><p className="mt-1 font-bold text-rose-600">{formatRupiah(expense)}</p></div></div>
      <div className={`${cardClass} space-y-3`}><p className="font-semibold">Pengeluaran per kategori</p>{categories.length === 0 ? <p className="text-sm text-ink-muted">Belum ada pengeluaran pada periode ini.</p> : categories.map(([name, total]) => <div key={name} className="flex justify-between text-sm"><span>{name}</span><span className="font-bold">{formatRupiah(total)}</span></div>)}</div>
    </div>
  );
}

function CurrencyPanel({ userId }: { userId: string }) {
  const [items, setItems] = useState<CurrencyAccount[]>([]);
  const [code, setCode] = useState('USD');
  const [name, setName] = useState('Dollar Amerika');
  const [symbol, setSymbol] = useState('$');
  const [rate, setRate] = useState('16700');
  const [amount, setAmount] = useState('');
  const [converted, setConverted] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void listCurrencies(userId).then(setItems).catch((err: unknown) => setError(err instanceof Error ? err.message : 'Mata uang gagal dimuat.'));
  }, [userId]);
  async function save(event: FormEvent) {
    event.preventDefault();
    const kurs = Number(rate);
    if (!code.trim() || !name.trim() || !Number.isFinite(kurs) || kurs <= 0) { setError('Lengkapi kode, nama, dan kurs yang valid.'); return; }
    try {
      await saveCurrency(userId, code.toUpperCase(), name.trim(), symbol || code, kurs);
      setItems(await listCurrencies(userId));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mata uang gagal disimpan.');
    }
  }
  function calculate() {
    const account = items.find((item) => item.code === code);
    const value = Number(amount);
    setConverted(account && value > 0 ? value * account.kursToIdr : null);
  }
  return (
    <div className="space-y-3">
      <form onSubmit={save} className={`${cardClass} space-y-3`}><div className="flex items-center gap-2"><Landmark className="h-5 w-5 text-mint-700" /><h2 className="font-semibold">Mata uang & kurs</h2></div><div className="grid grid-cols-2 gap-2"><input className={inputClass} maxLength={3} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /><input className={inputClass} value={symbol} onChange={(e) => setSymbol(e.target.value)} /></div><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /><input className={inputClass} inputMode="numeric" placeholder="1 unit = ... Rupiah" value={rate} onChange={(e) => setRate(e.target.value)} />{error && <p className="text-sm text-rose-600">{error}</p>}<button className={primaryButtonClass}>Simpan mata uang</button></form>
      <div className={`${cardClass} space-y-3`}><p className="font-semibold">Konversi ke Rupiah</p><select className={inputClass} value={code} onChange={(e) => setCode(e.target.value)}>{items.map((item) => <option key={item.code} value={item.code}>{item.code} - {item.nama}</option>)}</select><input className={inputClass} inputMode="numeric" placeholder="Nominal mata uang" value={amount} onChange={(e) => setAmount(e.target.value)} /><button type="button" onClick={calculate} className={primaryButtonClass}>Konversi</button>{converted !== null && <p className="rounded-2xl bg-mint-50 p-3 text-center font-bold text-mint-700">{formatRupiah(converted)}</p>}</div>
      {items.map((item) => <div key={item.code} className={`${cardClass} flex justify-between`}><div><p className="font-semibold">{item.code} · {item.nama}</p><p className="text-xs text-ink-muted">1 {item.code} = {formatRupiah(item.kursToIdr)}</p></div><p className="text-lg font-bold">{item.simbol}</p></div>)}
    </div>
  );
}

function NotesPanel({ userId }: { userId: string }) {
  const [items, setItems] = useState<FinancialNote[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { void listNotes(userId).then(setItems).catch((err: unknown) => setError(err instanceof Error ? err.message : 'Catatan gagal dimuat.')); }, [userId]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (title.trim().length < 2 || body.trim().length < 3) { setError('Judul minimal 2 karakter dan isi minimal 3 karakter.'); return; }
    try {
      await saveNote(userId, title.trim(), body.trim()); setItems(await listNotes(userId)); setTitle(''); setBody(''); setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Catatan gagal disimpan.');
    }
  }
  const filtered = items.filter((item) => `${item.judul} ${item.isi}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="space-y-3">{error && <p className="text-sm text-rose-600">{error}</p>}<form onSubmit={submit} className={`${cardClass} space-y-3`}><div className="flex items-center gap-2"><FileText className="h-5 w-5 text-mint-700" /><h2 className="font-semibold">Catatan finansial</h2></div><input className={inputClass} placeholder="Judul keputusan" value={title} onChange={(e) => setTitle(e.target.value)} /><textarea className={`${inputClass} min-h-24 resize-none`} placeholder="Tulis alasan, konteks, atau rencana..." value={body} onChange={(e) => setBody(e.target.value)} /><button className={primaryButtonClass}>Simpan catatan</button></form><input className={inputClass} placeholder="Cari catatan" value={search} onChange={(e) => setSearch(e.target.value)} />{filtered.map((item) => <div key={item.id} className={`${cardClass} relative`}><button type="button" onClick={async () => { try { await deleteNote(userId, item.id); setItems(await listNotes(userId)); setError(null); } catch (err) { setError(err instanceof Error ? err.message : 'Catatan gagal dihapus.'); } }} className="absolute right-3 top-3 rounded-full p-2 text-ink-muted hover:bg-rose-50 hover:text-rose-600" aria-label={`Hapus ${item.judul}`}><Trash2 className="h-4 w-4" /></button><p className="pr-10 font-semibold">{item.judul}</p><p className="mt-2 whitespace-pre-wrap text-sm text-ink-muted">{item.isi}</p></div>)}</div>
  );
}

function DebtsPanel({ userId }: { userId: string }) {
  const [items, setItems] = useState<DebtRecord[]>([]);
  const [type, setType] = useState<DebtRecord['tipe']>('utang');
  const [party, setParty] = useState('');
  const [amount, setAmount] = useState('');
  const [due, setDue] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { void listDebts(userId).then(setItems).catch((err: unknown) => setError(err instanceof Error ? err.message : 'Data utang/piutang gagal dimuat.')); }, [userId]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    const nominal = parseRupiahInput(amount);
    if (party.trim().length < 2 || nominal <= 0) { setError('Lengkapi pihak dan nominal.'); return; }
    try {
      await saveDebt(userId, type, party.trim(), nominal, due || null, note.trim()); setItems(await listDebts(userId)); setParty(''); setAmount(''); setDue(''); setNote(''); setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Data utang/piutang gagal disimpan.');
    }
  }
  async function settle(item: DebtRecord) {
    const raw = window.prompt(`Masukkan nominal pembayaran untuk ${item.pihak}`, String(item.tersisa));
    if (!raw) return;
    const value = parseRupiahInput(raw);
    if (value <= 0 || value > item.tersisa) { window.alert('Nominal pembayaran tidak valid.'); return; }
    try {
      await settleDebt(item.id, value); setItems(await listDebts(userId)); setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pelunasan gagal dicatat.');
    }
  }
  return (
    <div className="space-y-3"><form onSubmit={submit} className={`${cardClass} space-y-3`}><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setType('utang')} className={`rounded-full py-2 text-xs font-semibold ${type === 'utang' ? 'bg-ink text-white' : 'bg-canvas'}`}>Utang saya</button><button type="button" onClick={() => setType('piutang')} className={`rounded-full py-2 text-xs font-semibold ${type === 'piutang' ? 'bg-ink text-white' : 'bg-canvas'}`}>Piutang saya</button></div><input className={inputClass} placeholder="Nama pihak" value={party} onChange={(e) => setParty(e.target.value)} /><input className={inputClass} inputMode="numeric" placeholder="Nominal (Rp)" value={amount} onChange={(e) => setAmount(e.target.value)} /><input type="date" className={inputClass} value={due} onChange={(e) => setDue(e.target.value)} /><input className={inputClass} placeholder="Catatan (opsional)" value={note} onChange={(e) => setNote(e.target.value)} />{error && <p className="text-sm text-rose-600">{error}</p>}<button className={primaryButtonClass}>Simpan catatan</button></form>{items.map((item) => <div key={item.id} className={`${cardClass} space-y-3`}><div className="flex justify-between gap-3"><div><p className="font-semibold">{item.pihak}</p><p className="text-xs text-ink-muted">{item.tipe === 'utang' ? 'Utang saya' : 'Piutang saya'} · {item.status}</p></div><p className={`font-bold ${item.tipe === 'utang' ? 'text-rose-600' : 'text-mint-700'}`}>{formatRupiah(item.tersisa)}</p></div>{item.keterangan && <p className="text-xs text-ink-muted">{item.keterangan}</p>}<div className="flex gap-2">{item.status === 'aktif' && <button type="button" onClick={() => void settle(item)} className="rounded-full bg-mint-50 px-3 py-2 text-xs font-bold text-mint-700">Catat pelunasan</button>}<button type="button" onClick={async () => { try { await deleteDebt(userId, item.id); setItems(await listDebts(userId)); setError(null); } catch (err) { setError(err instanceof Error ? err.message : 'Data utang/piutang gagal dihapus.'); } }} className="rounded-full px-3 py-2 text-xs font-bold text-rose-600">Hapus</button></div></div>)}</div>
  );
}
