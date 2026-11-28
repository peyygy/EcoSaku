import { getSupabase } from '@/lib/db/client';
import type { NewTabungan, Tabungan } from '@/types';

export async function listTabungan(userId: string): Promise<Tabungan[]> {
  const supabase = getSupabase();
  const [{ data: goals, error: goalsError }, { data: deposits, error: depositsError }, { data: withdrawals, error: withdrawalsError }] = await Promise.all([
    supabase.from('tabungan').select('*').eq('user_id', userId).order('jatuh_tempo', { ascending: true, nullsFirst: false }).order('id'),
    supabase.from('tabungan_setoran').select('tabungan_id,jumlah').eq('user_id', userId),
    supabase.from('tabungan_penarikan').select('tabungan_id,jumlah').eq('user_id', userId),
  ]);
  if (goalsError) throw new Error(goalsError.message);
  if (depositsError) throw new Error(depositsError.message);
  if (withdrawalsError) throw new Error(withdrawalsError.message);
  const totals = new Map<number, number>();
  deposits.forEach((item) => totals.set(item.tabungan_id, (totals.get(item.tabungan_id) ?? 0) + item.jumlah));
  withdrawals.forEach((item) => totals.set(item.tabungan_id, (totals.get(item.tabungan_id) ?? 0) - item.jumlah));
  return goals.map((item) => ({
    id: item.id,
    nama: item.nama,
    jenis: item.jenis as Tabungan['jenis'],
    target: item.target,
    nominalHarian: item.nominal_harian,
    jatuhTempo: item.jatuh_tempo,
    terkunci: totals.get(item.id) ?? 0,
  }));
}

export async function insertTabungan(userId: string, input: NewTabungan): Promise<void> {
  const { error } = await getSupabase().from('tabungan').insert({
    user_id: userId,
    nama: input.nama,
    jenis: input.jenis,
    target: input.target,
    nominal_harian: input.nominalHarian,
    jatuh_tempo: input.jatuhTempo,
  });
  if (error) throw new Error(error.message);
}

export async function getTabunganById(userId: string, tabunganId: number): Promise<Tabungan | null> {
  return (await listTabungan(userId)).find((item) => item.id === tabunganId) ?? null;
}

export async function insertSetoran(userId: string, tabunganId: number, jumlah: number, tanggal: string): Promise<void> {
  const { error } = await getSupabase().from('tabungan_setoran').insert({
    user_id: userId,
    tabungan_id: tabunganId,
    jumlah,
    tanggal,
  });
  if (error) throw new Error(error.message);
}

export async function insertPenarikan(userId: string, tabunganId: number, jumlah: number, tanggal: string): Promise<void> {
  const { error } = await getSupabase().from('tabungan_penarikan').insert({
    user_id: userId,
    tabungan_id: tabunganId,
    jumlah,
    tanggal,
  });
  if (error) throw new Error(error.message);
}

export async function deleteTabungan(userId: string, tabunganId: number): Promise<void> {
  const { error } = await getSupabase().from('tabungan').delete().eq('user_id', userId).eq('id', tabunganId);
  if (error) throw new Error(error.message);
}

export async function getDanaTerkunci(userId: string): Promise<number> {
  const supabase = getSupabase();
  const [{ data: deposits, error: depositsError }, { data: withdrawals, error: withdrawalsError }] = await Promise.all([
    supabase.from('tabungan_setoran').select('jumlah').eq('user_id', userId),
    supabase.from('tabungan_penarikan').select('jumlah').eq('user_id', userId),
  ]);
  if (depositsError) throw new Error(depositsError.message);
  if (withdrawalsError) throw new Error(withdrawalsError.message);
  return deposits.reduce((total, item) => total + item.jumlah, 0) - withdrawals.reduce((total, item) => total + item.jumlah, 0);
}
