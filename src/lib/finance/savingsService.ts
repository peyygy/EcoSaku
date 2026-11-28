import { deleteTabungan, getTabunganById, insertPenarikan, insertSetoran, insertTabungan } from '@/lib/repositories/savingsRepository';
import { assertSaldoCukup, validateJumlah } from '@/lib/finance/transactionService';
import { todayISO, formatRupiah } from '@/lib/utils/format';
import type { FinanceSummary, NewTabungan, UserAccount } from '@/types';

const FLEXIBLE_TARGET = 2147483647;

export async function createTabunganGoal(userId: string, input: NewTabungan): Promise<void> {
  const nama = input.nama.trim().replace(/\s+/g, ' ');
  if (nama.length < 3 || nama.length > 60) throw new Error('Nama tabungan harus 3 sampai 60 karakter.');
  if (input.jenis !== 'fleksibel') validateJumlah(input.target);
  if (input.jenis === 'harian') validateJumlah(input.nominalHarian);
  if (input.jenis === 'cicilan' && !input.jatuhTempo) throw new Error('Isi tanggal jatuh tempo cicilan.');
  await insertTabungan(userId, { ...input, nama, target: input.jenis === 'fleksibel' ? FLEXIBLE_TARGET : input.target });
}

export async function depositTabungan(user: UserAccount, summary: FinanceSummary, tabunganId: number, jumlah: number): Promise<void> {
  validateJumlah(jumlah);
  const tabungan = await getTabunganById(user.id, tabunganId);
  if (!tabungan) throw new Error('Tabungan tidak ditemukan.');
  if (tabungan.jenis !== 'fleksibel' && tabungan.target - tabungan.terkunci <= 0) throw new Error('Target ini sudah tercapai.');
  if (tabungan.jenis !== 'fleksibel' && jumlah > tabungan.target - tabungan.terkunci) throw new Error(`Setoran melebihi sisa target ${formatRupiah(tabungan.target - tabungan.terkunci)}.`);
  assertSaldoCukup(summary, jumlah, 'pribadi');
  await insertSetoran(user.id, tabunganId, jumlah, todayISO());
}

export async function withdrawTabungan(user: UserAccount, tabunganId: number, jumlah: number): Promise<void> {
  validateJumlah(jumlah);
  const tabungan = await getTabunganById(user.id, tabunganId);
  if (!tabungan || tabungan.jenis !== 'fleksibel') throw new Error('Tabungan fleksibel tidak ditemukan.');
  if (jumlah > tabungan.terkunci) throw new Error(`Saldo tersedia ${formatRupiah(tabungan.terkunci)}.`);
  await insertPenarikan(user.id, tabunganId, jumlah, todayISO());
}

export async function removeTabungan(userId: string, tabunganId: number): Promise<void> {
  await deleteTabungan(userId, tabunganId);
}
