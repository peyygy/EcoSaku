import { assertSaldoCukup, recordTransaksiWithEWallet, validateJumlah } from '@/lib/finance/transactionService';
import { findOrCreateBalancePlace } from '@/lib/repositories/balancePlaceRepository';
import type { EWalletImportRecord } from '@/lib/repositories/ewalletRepository';
import { todayISO } from '@/lib/utils/format';
import type { EWalletProvider, FinanceSummary, UserAccount } from '@/types';

const DUPLIKAT_PATTERN = /duplicate key|ewallet_transaksi_user_id_referensi_key/i;

export async function topUpEWallet(user: UserAccount, summary: FinanceSummary, provider: EWalletProvider, kategori: string, jumlah: number, catatan?: string): Promise<void> {
  validateJumlah(jumlah);
  const teksCatatan = catatan?.trim() ?? '';
  if (teksCatatan.length > 0 && teksCatatan.length < 5) {
    throw new Error('Catatan notifikasi minimal 5 karakter.');
  }
  await catatEWallet(user, summary, { provider, kategori, arah: 'masuk', jumlah, pihak: 'Top-up simulasi', referensi: `TOPUP${Date.now()}`, teksAsli: teksCatatan || `${provider}: Top-up simulasi Rp${jumlah}`, tanggal: todayISO() }, kategori);
}

async function catatEWallet(user: UserAccount, summary: FinanceSummary, record: EWalletImportRecord, kategori: string): Promise<void> {
  const isMasuk = record.arah === 'masuk';
  if (!isMasuk) assertSaldoCukup(summary, record.jumlah, 'pribadi');
  const place = await findOrCreateBalancePlace(user.id, kategori);
  if (!isMasuk && record.jumlah > place.saldo) {
    throw new Error(`Saldo ${kategori} tidak cukup. Tersedia ${place.saldo.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })}.`);
  }
  const keterangan = isMasuk ? `${kategori} dari ${record.pihak} (Ref ${record.referensi})` : `${kategori} ke ${record.pihak} (Ref ${record.referensi})`;
  try {
    await recordTransaksiWithEWallet({ tipe: isMasuk ? 'pemasukan' : 'pengeluaran', kategori, jumlah: record.jumlah, kelasDana: 'pribadi', keterangan, sumber: 'ewallet', tanggal: record.tanggal, balancePlaceId: place.id }, { ...record, kategori });
  } catch (error) {
    if (error instanceof Error && DUPLIKAT_PATTERN.test(error.message)) throw new Error('Referensi ini sudah pernah dicatat.');
    throw error;
  }
}
