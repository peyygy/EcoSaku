import { useState, type FormEvent } from 'react';
import { Modal } from '@/components/ui/Modal';
import { inputClass, primaryButtonClass } from '@/components/ui/styles';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { depositTabungan } from '@/lib/finance/savingsService';
import { formatRupiah, parseRupiahInput } from '@/lib/utils/format';
import type { Tabungan } from '@/types';

export function DepositModal({ tabungan, onClose }: { tabungan: Tabungan; onClose: () => void }) {
  const { user } = useAuth();
  const { summary, reload } = useFinance();
  const [jumlah, setJumlah] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sisaTarget = tabungan.target - tabungan.terkunci;
  const fleksibel = tabungan.jenis === 'fleksibel';

  async function simpan(nominal: number) {
    if (!user || !summary) return;
    setError(null);
    setBusy(true);
    try {
      await depositTabungan(user, summary, tabungan.id, nominal);
      await reload();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyetor dana.');
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void simpan(parseRupiahInput(jumlah));
  }

  return (
    <Modal title={`Setor ke ${tabungan.nama}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-ink-muted">
          {fleksibel ? `Saldo saat ini ${formatRupiah(tabungan.terkunci)}. Dana bisa dicairkan kapan saja.` : `Sisa target ${formatRupiah(sisaTarget)}. Dana yang disetor akan terkunci dan tidak bisa dipakai sebagai uang saku.`}
        </p>
        <input className={inputClass} inputMode="numeric" placeholder="Jumlah setoran (Rp)" value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
        {tabungan.jenis === 'harian' && tabungan.nominalHarian > 0 && (
          <button type="button" disabled={busy} onClick={() => void simpan(tabungan.nominalHarian)} className="scale-press w-full rounded-full border border-mint-500 py-2 text-sm font-semibold text-mint-700 hover:bg-mint-50">
            Setor {formatRupiah(tabungan.nominalHarian)} (menabung hari ini)
          </button>
        )}
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy ? 'Menyimpan...' : 'Setor dana'}
        </button>
      </form>
    </Modal>
  );
}
