import { getSupabase } from '@/lib/db/client';
import type { SaldoTotals, TipeTransaksi, Transaksi } from '@/types';

export async function listTransaksi(userId: string, tipe?: TipeTransaksi): Promise<Transaksi[]> {
  const supabase = getSupabase();
  let query = supabase.from('transactions').select('*').eq('user_id', userId);
  if (tipe) query = query.eq('tipe', tipe);
  const { data, error } = await query.order('tanggal', { ascending: false }).order('id', { ascending: false });
  if (error) throw new Error(error.message);

  const placeIds = [...new Set(data.flatMap((item) => [item.balance_place_id, item.to_balance_place_id]).filter((id): id is number => id !== null))];
  const namesById = new Map<number, string>();
  if (placeIds.length) {
    const { data: places, error: placesError } = await supabase.from('balance_places').select('id,nama').in('id', placeIds);
    if (placesError) throw new Error(placesError.message);
    places.forEach((place) => namesById.set(place.id, place.nama));
  }
  return data.map((item) => ({
    id: item.id,
    tipe: item.tipe as Transaksi['tipe'],
    kategori: item.kategori,
    jumlah: item.jumlah,
    kelasDana: item.kelas_dana as Transaksi['kelasDana'],
    keterangan: item.keterangan,
    sumber: item.sumber as Transaksi['sumber'],
    tanggal: item.tanggal,
    balancePlaceId: item.balance_place_id,
    balancePlaceName: item.balance_place_id === null ? null : namesById.get(item.balance_place_id) ?? null,
    toBalancePlaceId: item.to_balance_place_id,
    toBalancePlaceName: item.to_balance_place_id === null ? null : namesById.get(item.to_balance_place_id) ?? null,
  }));
}

export async function deleteTransaksi(transactionId: number): Promise<void> {
  const { error } = await getSupabase().rpc('delete_transaction', { p_id: transactionId });
  if (error) throw new Error(error.message);
}

export async function deleteTransaksiByMonth(month: string): Promise<void> {
  const { error } = await getSupabase().rpc('delete_transactions_for_month', { p_month: month });
  if (error) throw new Error(error.message);
}

export async function getSaldoTotals(userId: string, awalMinggu: string, awalBulan: string): Promise<SaldoTotals> {
  const { data, error } = await getSupabase()
    .from('transactions')
    .select('tipe,jumlah,kelas_dana,tanggal')
    .eq('user_id', userId);
  if (error) throw new Error(error.message);

  const totals: SaldoTotals = {
    danaPribadi: 0,
    danaTitipan: 0,
    danaModalBisnis: 0,
    pengeluaranMinggu: 0,
    pengeluaranBulan: 0,
  };
  for (const item of data) {
    const sign = item.tipe === 'pemasukan' ? 1 : item.tipe === 'pengeluaran' ? -1 : 0;
    if (item.kelas_dana === 'pribadi') totals.danaPribadi += sign * item.jumlah;
    if (item.kelas_dana === 'titipan') totals.danaTitipan += sign * item.jumlah;
    if (item.kelas_dana === 'modal_bisnis') totals.danaModalBisnis += sign * item.jumlah;
    if (item.tipe === 'pengeluaran' && item.kelas_dana === 'pribadi') {
      if (item.tanggal >= awalMinggu) totals.pengeluaranMinggu += item.jumlah;
      if (item.tanggal >= awalBulan) totals.pengeluaranBulan += item.jumlah;
    }
  }
  return totals;
}
