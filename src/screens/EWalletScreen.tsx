import { useEffect, useState, type FormEvent } from 'react';
import { Smartphone, Trash2 } from 'lucide-react';
import { cardClass, inputClass, primaryButtonClass } from '@/components/ui/styles';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { getSupabase } from '@/lib/db/client';
import { topUpEWallet } from '@/lib/finance/ewalletService';
import { deleteEWalletLog, listEWalletLog } from '@/lib/repositories/ewalletRepository';
import { formatRupiah, formatTanggal, parseRupiahInput } from '@/lib/utils/format';
import type { EWalletLog, EWalletProvider } from '@/types';

const PROVIDERS: { id: EWalletProvider; label: string }[] = [{ id: 'GOPAY', label: 'GoPay' }, { id: 'OVO', label: 'OVO' }, { id: 'DANA', label: 'DANA' }, { id: 'SHOPEEPAY', label: 'ShopeePay' }];
type Pesan = { tone: 'ok' | 'error'; text: string } | null;

export function EWalletScreen() {
  const { user } = useAuth();
  const { summary, reload } = useFinance();
  const [logs, setLogs] = useState<EWalletLog[]>([]);
  const [version, setVersion] = useState(0);
  const [provider, setProvider] = useState<EWalletProvider>('GOPAY');
  const [jumlahTopUp, setJumlahTopUp] = useState('');
  const [teks, setTeks] = useState('');
  const [pesan, setPesan] = useState<Pesan>(null);
  const [busy, setBusy] = useState(false);
  const [sandboxPesan, setSandboxPesan] = useState<Pesan>(null);
  const [sandboxBusy, setSandboxBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    listEWalletLog(user.id).then((walletLogs) => {
      if (!active) return;
      setLogs(walletLogs);
      setPesan(null);
    }).catch((error: unknown) => {
      if (active) setPesan({ tone: 'error', text: error instanceof Error ? error.message : 'Riwayat e-wallet gagal dimuat.' });
    });
    return () => { active = false; };
  }, [user, version]);

  async function selesai(success: string, action: () => Promise<void>): Promise<void> {
    if (!user || !summary) return;
    setBusy(true);
    setPesan(null);
    try { await action(); await reload(); setVersion((value) => value + 1); setPesan({ tone: 'ok', text: success }); }
    catch (err) { setPesan({ tone: 'error', text: err instanceof Error ? err.message : 'Gagal memproses data.' }); }
    finally { setBusy(false); }
  }

  function handleTopUp(event: FormEvent): void {
    event.preventDefault();
    if (!user || !summary) return;
    const catatan = teks.trim();
    if (catatan.length > 0 && catatan.length < 5) {
      setPesan({ tone: 'error', text: 'Catatan notifikasi minimal 5 karakter.' });
      return;
    }
    const providerLabel = PROVIDERS.find((item) => item.id === provider)?.label ?? provider;
    void selesai('Top-up berhasil dicatat dan masuk ke kartu saldo.', async () => {
      await topUpEWallet(user, summary, provider, providerLabel, parseRupiahInput(jumlahTopUp), catatan);
      setJumlahTopUp('');
      setTeks('');
    });
  }

  async function hapusLog(log: EWalletLog): Promise<void> {
    if (!user || !window.confirm('Hapus riwayat e-wallet ini? Transaksi terkait juga akan dihapus.')) return;
    try {
      await deleteEWalletLog(log.id);
      setLogs((current) => current.filter((item) => item.id !== log.id));
      await reload();
      setPesan({ tone: 'ok', text: 'Riwayat e-wallet dan transaksi terkait berhasil dihapus.' });
    } catch (err) {
      setPesan({ tone: 'error', text: err instanceof Error ? err.message : 'Riwayat e-wallet gagal dihapus.' });
    }
  }

  async function tesBrankasSandbox(): Promise<void> {
    setSandboxBusy(true);
    setSandboxPesan(null);
    try {
      const { data, error } = await getSupabase().functions.invoke<{ statementId: string; status: string }>(
        'brankas-sandbox',
        { body: { acknowledgedSandbox: true } },
      );
      if (error) {
        const context = 'context' in error ? error.context : null;
        if (context instanceof Response) {
          const details: unknown = await context.clone().json().catch(() => null);
          if (
            typeof details === 'object' &&
            details !== null &&
            'error' in details &&
            typeof details.error === 'string'
          ) {
            throw new Error(details.error);
          }
        }
        throw new Error(error.message);
      }
      if (!data) throw new Error('Brankas sandbox tidak mengembalikan hasil.');
      setSandboxPesan({
        tone: 'ok',
        text: `Permintaan sandbox diterima. Status: ${data.status}. ID: ${data.statementId}`,
      });
    } catch (err) {
      setSandboxPesan({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Tes Brankas sandbox gagal.',
      });
    } finally {
      setSandboxBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5 px-4 pb-32 pt-8">
      <header className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white"><Smartphone className="h-5 w-5" /></span>
        <div><p className="text-sm text-ink-muted">Simulasi integrasi</p><h1 className="text-xl font-bold">E-Wallet</h1></div>
      </header>

      <div className={`${cardClass} space-y-5`}>
        <form onSubmit={handleTopUp} className="space-y-4">
          <h2 className="font-semibold">Top-up saldo</h2>
          <div className="grid grid-cols-4 gap-2">
            {PROVIDERS.map((item) => (
              <button key={item.id} type="button" onClick={() => setProvider(item.id)} className={`rounded-full py-2 text-xs font-semibold transition ${provider === item.id ? 'bg-ink text-white' : 'bg-canvas text-ink'}`}>
                {item.label}
              </button>
            ))}
          </div>
          <input className={inputClass} inputMode="numeric" placeholder="Jumlah top-up (Rp)" value={jumlahTopUp} onChange={(e) => setJumlahTopUp(e.target.value)} />
          <div>
            <h2 className="font-semibold">Catatan notifikasi (opsional)</h2>
            <p className="mt-1 text-xs text-ink-muted">Boleh dikosongkan. Format catatan bebas, minimal 5 karakter jika diisi.</p>
          </div>
          <textarea className={`${inputClass} min-h-24 resize-none`} placeholder="Tulis atau tempel catatan notifikasi (opsional)" value={teks} onChange={(e) => setTeks(e.target.value)} />
          {pesan && <p className={`text-sm ${pesan.tone === 'ok' ? 'text-mint-700' : 'text-rose-600'}`}>{pesan.text}</p>}
          <button type="submit" disabled={busy} className={primaryButtonClass}>Catat top-up</button>
        </form>
      </div>

      <section className={`${cardClass} space-y-3`}>
        <div>
          <h2 className="font-semibold">Uji Brankas sandbox</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Mengirim permintaan statement ke akun dummy Brankas. Ini bukan koneksi ke GoPay, DANA, OVO, ShopeePay, atau rekening asli.
            Jangan masukkan PIN, kata sandi, atau OTP.
          </p>
        </div>
        {sandboxPesan && (
          <p className={`text-sm ${sandboxPesan.tone === 'ok' ? 'text-mint-700' : 'text-rose-600'}`}>
            {sandboxPesan.text}
          </p>
        )}
        <button type="button" disabled={sandboxBusy} onClick={() => void tesBrankasSandbox()} className={primaryButtonClass}>
          {sandboxBusy ? 'Menghubungkan...' : 'Uji akun dummy'}
        </button>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Riwayat e-wallet</h2>
        {logs.length === 0 && <p className="text-sm text-ink-muted">Belum ada transaksi e-wallet.</p>}
        {logs.map((log) => (
          <div key={log.id} className={`${cardClass} !p-4`}>
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-sm font-semibold">{log.kategori} ? {log.arah === 'masuk' ? 'Masuk' : 'Keluar'}</p><p className="mt-1 text-xs text-ink-muted">Metode: {log.kategori}</p></div>
              <div className="flex items-center gap-2">
                <p className={`text-sm font-semibold ${log.arah === 'masuk' ? 'text-mint-700' : 'text-ink'}`}>{log.arah === 'masuk' ? '+' : '-'}{formatRupiah(log.jumlah)}</p>
                <button type="button" onClick={() => void hapusLog(log)} className="rounded-full p-2 text-ink-muted hover:bg-rose-50 hover:text-rose-600" aria-label="Hapus riwayat e-wallet"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
            <p className="mt-1 text-xs text-ink-muted">{log.pihak} ? Ref {log.referensi} ? {formatTanggal(log.tanggal)}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
