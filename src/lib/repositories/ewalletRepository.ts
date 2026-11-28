import { getSupabase } from '@/lib/db/client';
import type { EWalletLog, EWalletProvider } from '@/types';

export interface EWalletImportRecord {
  provider: EWalletProvider;
  kategori?: string;
  arah: 'masuk' | 'keluar';
  jumlah: number;
  pihak: string;
  referensi: string;
  teksAsli: string;
  tanggal: string;
}

export async function listEWalletLog(userId: string): Promise<EWalletLog[]> {
  const { data, error } = await getSupabase()
    .from('ewallet_transaksi')
    .select('id,provider,kategori,arah,jumlah,pihak,referensi,tanggal')
    .eq('user_id', userId)
    .order('id', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return data.map((item) => ({
    ...item,
    provider: item.provider as EWalletProvider,
    arah: item.arah as EWalletLog['arah'],
  }));
}

export async function deleteEWalletLog(logId: number): Promise<void> {
  const { error } = await getSupabase().rpc('delete_ewallet_log', { p_id: logId });
  if (error) throw new Error(error.message);
}
