import { useState, type FormEvent } from 'react';
import { Modal } from '@/components/ui/Modal';
import { inputClass, primaryButtonClass } from '@/components/ui/styles';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { withdrawTabungan } from '@/lib/finance/savingsService';
import { formatRupiah, parseRupiahInput } from '@/lib/utils/format';
import type { Tabungan } from '@/types';

export function WithdrawModal({ tabungan, onClose }: { tabungan: Tabungan; onClose: () => void }) {
  const { user } = useAuth(); const { reload } = useFinance(); const [jumlah, setJumlah] = useState(''); const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  async function handleSubmit(event: FormEvent) { event.preventDefault(); if (!user) return; setError(null); setBusy(true); try { await withdrawTabungan(user, tabungan.id, parseRupiahInput(jumlah)); await reload(); onClose(); } catch (err) { setError(err instanceof Error ? err.message : 'Gagal menarik dana.'); } finally { setBusy(false); } }
  return <Modal title={`Tarik dari ${tabungan.nama}`} onClose={onClose}><form onSubmit={handleSubmit} className="space-y-4"><p className="text-sm text-ink-muted">Saldo tersedia {formatRupiah(tabungan.terkunci)}.</p><input className={inputClass} inputMode="numeric" placeholder="Jumlah pencairan (Rp)" value={jumlah} onChange={(e) => setJumlah(e.target.value)} autoFocus />{error && <p className="text-sm text-rose-600">{error}</p>}<button type="submit" disabled={busy} className={primaryButtonClass}>{busy ? 'Memproses...' : 'Tarik dana'}</button></form></Modal>;
}
