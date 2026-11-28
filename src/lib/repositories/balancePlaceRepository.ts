import { getSupabase } from '@/lib/db/client';
import type { BalancePlace, NewBalancePlace, Transaksi } from '@/types';

const DEFAULT_PLACES: NewBalancePlace[] = [
  { nama: 'Cash', saldo: 0 },
  { nama: 'GoPay', saldo: 0 },
  { nama: 'DANA', saldo: 0 },
];

export async function listBalancePlaces(userId: string): Promise<BalancePlace[]> {
  const supabase = getSupabase();
  let { data, error } = await supabase.from('balance_places').select('id,nama,saldo').eq('user_id', userId).order('id');
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Tempat saldo gagal dimuat.');
  if (!data.length) {
    const { error: seedError } = await supabase
      .from('balance_places')
      .upsert(DEFAULT_PLACES.map((place) => ({ ...place, user_id: userId })), { onConflict: 'user_id,nama', ignoreDuplicates: true });
    if (seedError) throw new Error(seedError.message);
    ({ data, error } = await supabase.from('balance_places').select('id,nama,saldo').eq('user_id', userId).order('id'));
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Tempat saldo gagal dimuat.');
  }
  return data;
}

export async function findOrCreateBalancePlace(userId: string, name: string): Promise<BalancePlace> {
  const supabase = getSupabase();
  const trimmedName = name.trim();
  const { error: insertError } = await supabase
    .from('balance_places')
    .upsert({ user_id: userId, nama: trimmedName, saldo: 0 }, { onConflict: 'user_id,nama', ignoreDuplicates: true });
  if (insertError) throw new Error(insertError.message);
  const { data, error } = await supabase
    .from('balance_places')
    .select('id,nama,saldo')
    .eq('user_id', userId)
    .eq('nama', trimmedName)
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function getBalancePlace(userId: string, placeId: number): Promise<BalancePlace | null> {
  const { data, error } = await getSupabase()
    .from('balance_places')
    .select('id,nama,saldo')
    .eq('user_id', userId)
    .eq('id', placeId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function listBalancePlaceTransactions(userId: string, placeId: number): Promise<Transaksi[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .or(`balance_place_id.eq.${placeId},to_balance_place_id.eq.${placeId}`)
    .order('tanggal', { ascending: false })
    .order('id', { ascending: false });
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

export async function insertBalancePlace(userId: string, input: NewBalancePlace): Promise<BalancePlace> {
  const { data, error } = await getSupabase()
    .from('balance_places')
    .insert({ user_id: userId, nama: input.nama.trim(), saldo: input.saldo })
    .select('id,nama,saldo')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function insertBalancePlaceWithOpeningTransaction(input: NewBalancePlace): Promise<BalancePlace> {
  const { data, error } = await getSupabase().rpc('create_balance_place_with_opening_balance', {
    p_nama: input.nama.trim(),
    p_saldo: input.saldo,
  });
  if (error) throw new Error(error.message);
  if (!data[0]) throw new Error('Tempat saldo gagal disimpan.');
  return data[0];
}

export async function updateBalancePlace(userId: string, placeId: number, saldo: number): Promise<BalancePlace> {
  const { data, error } = await getSupabase()
    .from('balance_places')
    .update({ saldo })
    .eq('id', placeId)
    .eq('user_id', userId)
    .select('id,nama,saldo')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteBalancePlace(placeId: number): Promise<void> {
  const { error } = await getSupabase().rpc('delete_balance_place', { p_id: placeId });
  if (error) throw new Error(error.message);
}
