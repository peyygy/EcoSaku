import { getSupabase } from '@/lib/db/client';
import { todayISO } from '@/lib/utils/format';
import type { BillReminder, CategoryBudget, CurrencyAccount, DebtRecord, FinancialNote } from '@/types';

export async function listCategoryBudgets(userId: string, month: string): Promise<CategoryBudget[]> {
  const { data, error } = await getSupabase()
    .from('category_budgets')
    .select('id,kategori,nominal,bulan')
    .eq('user_id', userId)
    .eq('bulan', month)
    .order('kategori');
  if (error) throw new Error(error.message);
  return data;
}

export async function saveCategoryBudget(userId: string, kategori: string, nominal: number, bulan: string): Promise<void> {
  const { error } = await getSupabase()
    .from('category_budgets')
    .upsert({ user_id: userId, kategori, nominal, bulan }, { onConflict: 'user_id,kategori,bulan' });
  if (error) throw new Error(error.message);
}

export async function listBills(userId: string): Promise<BillReminder[]> {
  const { data, error } = await getSupabase()
    .from('bill_reminders')
    .select('id,nama,nominal,jatuh_tempo,frekuensi,lunas')
    .eq('user_id', userId)
    .order('lunas')
    .order('jatuh_tempo');
  if (error) throw new Error(error.message);
  return data.map((item) => ({
    id: item.id,
    nama: item.nama,
    nominal: item.nominal,
    jatuhTempo: item.jatuh_tempo,
    frekuensi: item.frekuensi as BillReminder['frekuensi'],
    lunas: item.lunas,
  }));
}

export async function saveBill(userId: string, nama: string, nominal: number, jatuhTempo: string, frekuensi: BillReminder['frekuensi']): Promise<void> {
  const { error } = await getSupabase().from('bill_reminders').insert({
    user_id: userId, nama, nominal, jatuh_tempo: jatuhTempo, frekuensi,
  });
  if (error) throw new Error(error.message);
}

export async function setBillPaid(userId: string, id: number, lunas: boolean): Promise<void> {
  const { error } = await getSupabase().from('bill_reminders').update({ lunas }).eq('id', id).eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function deleteBill(userId: string, id: number): Promise<void> {
  const { error } = await getSupabase().from('bill_reminders').delete().eq('id', id).eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function listNotes(userId: string): Promise<FinancialNote[]> {
  const { data, error } = await getSupabase()
    .from('financial_notes')
    .select('id,judul,isi,tanggal')
    .eq('user_id', userId)
    .order('tanggal', { ascending: false })
    .order('id', { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

export async function saveNote(userId: string, judul: string, isi: string): Promise<void> {
  const { error } = await getSupabase().from('financial_notes').insert({
    user_id: userId, judul, isi, tanggal: todayISO(),
  });
  if (error) throw new Error(error.message);
}

export async function deleteNote(userId: string, id: number): Promise<void> {
  const { error } = await getSupabase().from('financial_notes').delete().eq('id', id).eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function listDebts(userId: string): Promise<DebtRecord[]> {
  const { data, error } = await getSupabase()
    .from('debt_records')
    .select('id,tipe,pihak,nominal,tersisa,jatuh_tempo,status,keterangan')
    .eq('user_id', userId)
    .order('status')
    .order('jatuh_tempo', { ascending: true, nullsFirst: false });
  if (error) throw new Error(error.message);
  return data.map((item) => ({
    id: item.id,
    tipe: item.tipe as DebtRecord['tipe'],
    pihak: item.pihak,
    nominal: item.nominal,
    tersisa: item.tersisa,
    jatuhTempo: item.jatuh_tempo,
    status: item.status as DebtRecord['status'],
    keterangan: item.keterangan,
  }));
}

export async function saveDebt(userId: string, tipe: DebtRecord['tipe'], pihak: string, nominal: number, jatuhTempo: string | null, keterangan: string): Promise<void> {
  const { error } = await getSupabase().from('debt_records').insert({
    user_id: userId, tipe, pihak, nominal, tersisa: nominal, jatuh_tempo: jatuhTempo, status: 'aktif', keterangan,
  });
  if (error) throw new Error(error.message);
}

export async function settleDebt(id: number, amount: number): Promise<void> {
  const { error } = await getSupabase().rpc('settle_debt', { p_id: id, p_amount: amount });
  if (error) throw new Error(error.message);
}

export async function deleteDebt(userId: string, id: number): Promise<void> {
  const { error } = await getSupabase().from('debt_records').delete().eq('id', id).eq('user_id', userId);
  if (error) throw new Error(error.message);
}

const DEFAULT_CURRENCIES: Omit<CurrencyAccount, 'id'>[] = [
  { code: 'IDR', nama: 'Rupiah', simbol: 'Rp', kursToIdr: 1 },
  { code: 'USD', nama: 'Dollar Amerika', simbol: '$', kursToIdr: 16700 },
  { code: 'EUR', nama: 'Euro', simbol: '€', kursToIdr: 18000 },
  { code: 'MYR', nama: 'Ringgit', simbol: 'RM', kursToIdr: 3800 },
];

export async function listCurrencies(userId: string): Promise<CurrencyAccount[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('currency_accounts')
    .select('code,nama,simbol,kurs_to_idr')
    .eq('user_id', userId)
    .order('code');
  if (error) throw new Error(error.message);
  if (data.length) return data.map((item) => ({ code: item.code, nama: item.nama, simbol: item.simbol, kursToIdr: item.kurs_to_idr }));
  const { error: insertError } = await supabase.from('currency_accounts').upsert(
    DEFAULT_CURRENCIES.map((item) => ({
      user_id: userId,
      code: item.code,
      nama: item.nama,
      simbol: item.simbol,
      kurs_to_idr: item.kursToIdr,
    })),
    { onConflict: 'user_id,code', ignoreDuplicates: true },
  );
  if (insertError) throw new Error(insertError.message);
  return listCurrencies(userId);
}

export async function saveCurrency(userId: string, code: string, nama: string, simbol: string, kursToIdr: number): Promise<void> {
  const { error } = await getSupabase()
    .from('currency_accounts')
    .upsert(
      { user_id: userId, code, nama, simbol, kurs_to_idr: kursToIdr },
      { onConflict: 'user_id,code' },
    );
  if (error) throw new Error(error.message);
}
