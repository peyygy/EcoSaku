import { getSupabase } from '@/lib/db/client';
import { getBalancePlace } from '@/lib/repositories/balancePlaceRepository';
import type { EWalletImportRecord } from '@/lib/repositories/ewalletRepository';
import { formatRupiah, todayISO } from '@/lib/utils/format';
import { JUMLAH_MAKSIMAL } from '@/lib/finance/categories';
import type { FinanceSummary, KelasDana, NewTransaksi, TipeTransaksi, UserAccount } from '@/types';

export interface ManualTransaksiInput {
  tipe: TipeTransaksi;
  kategori: string;
  jumlah: number;
  kelasDana: KelasDana;
  keterangan: string;
  balancePlaceId: number | null;
  toBalancePlaceId?: number | null;
}

export function validateJumlah(jumlah: number): void {
  if (!Number.isInteger(jumlah) || jumlah <= 0) throw new Error('Masukkan jumlah uang yang valid.');
  if (jumlah > JUMLAH_MAKSIMAL) throw new Error(`Jumlah maksimal ${formatRupiah(JUMLAH_MAKSIMAL)}.`);
}

export function assertSaldoCukup(summary: FinanceSummary, jumlah: number, kelasDana: KelasDana): void {
  const tersedia: Record<KelasDana, number> = { pribadi: summary.uangSiapPakai, titipan: summary.danaTitipan, modal_bisnis: summary.danaModalBisnis, mutasi_internal: summary.uangSiapPakai };
  if (jumlah > tersedia[kelasDana]) throw new Error(`Saldo tidak cukup. Tersedia ${formatRupiah(Math.max(tersedia[kelasDana], 0))}.`);
}

export async function createManualTransaksi(user: UserAccount, summary: FinanceSummary, input: ManualTransaksiInput): Promise<void> {
  validateJumlah(input.jumlah);
  if (!input.kategori || input.kategori.trim().length < 2) throw new Error('Pilih kategori yang valid.');
  if ((input.tipe === 'mutasi') !== (input.kelasDana === 'mutasi_internal')) throw new Error('Kombinasi jenis dan klasifikasi dana tidak valid.');
  if (input.tipe === 'pengeluaran' || input.tipe === 'mutasi') assertSaldoCukup(summary, input.jumlah, input.kelasDana);

  if (input.tipe === 'mutasi' || input.tipe === 'pengeluaran') {
    if (!input.balancePlaceId) throw new Error('Pilih tempat saldo.');
    const source = await getBalancePlace(user.id, input.balancePlaceId);
    if (!source) throw new Error(input.tipe === 'mutasi' ? 'Tempat saldo asal tidak ditemukan.' : 'Tempat saldo tidak ditemukan.');
    if (input.jumlah > source.saldo) {
      throw new Error(`Saldo ${input.tipe === 'mutasi' ? 'tempat asal' : 'di tempat ini'} tidak cukup. Tersedia ${formatRupiah(source.saldo)}.`);
    }
  }

  if (input.tipe === 'mutasi') {
    if (!input.toBalancePlaceId) throw new Error('Pilih tempat saldo tujuan.');
    if (input.balancePlaceId === input.toBalancePlaceId) throw new Error('Tempat saldo asal dan tujuan harus berbeda.');
    if (!await getBalancePlace(user.id, input.toBalancePlaceId)) throw new Error('Tempat saldo tujuan tidak ditemukan.');
  } else if (input.toBalancePlaceId != null) {
    throw new Error('Tempat saldo tujuan hanya dapat digunakan untuk mutasi.');
  }

  const keterangan = input.keterangan.trim().replace(/\s+/g, ' ');
  if (keterangan.length > 120) throw new Error('Keterangan maksimal 120 karakter.');
  await recordTransaksiWithEWallet({
    tipe: input.tipe,
    kategori: input.kategori,
    jumlah: input.jumlah,
    kelasDana: input.kelasDana,
    keterangan,
    sumber: 'manual',
    tanggal: todayISO(),
    balancePlaceId: input.balancePlaceId,
    toBalancePlaceId: input.toBalancePlaceId,
  }, null);
}

export async function recordTransaksiWithEWallet(transaksi: NewTransaksi, ewallet: EWalletImportRecord | null): Promise<void> {
  const { error } = await getSupabase().rpc('record_transaction', {
    p_tipe: transaksi.tipe,
    p_kategori: transaksi.kategori,
    p_jumlah: transaksi.jumlah,
    p_kelas_dana: transaksi.kelasDana,
    p_keterangan: transaksi.keterangan,
    p_sumber: transaksi.sumber,
    p_tanggal: transaksi.tanggal,
    p_balance_place_id: transaksi.balancePlaceId ?? null,
    p_to_balance_place_id: transaksi.toBalancePlaceId ?? null,
    p_ewallet: ewallet ? { ...ewallet } : null,
  });
  if (error) throw new Error(error.message);
}
