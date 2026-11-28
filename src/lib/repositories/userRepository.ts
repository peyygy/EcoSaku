import { getSupabase } from '@/lib/db/client';
import type { UserAccount } from '@/types';

export async function findUserById(id: string): Promise<UserAccount | null> {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select('id, nama, email, anggaran_mingguan')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return { id: data.id, nama: data.nama, email: data.email, anggaranMingguan: data.anggaran_mingguan };
}

export async function updateAnggaranMingguan(userId: string, anggaran: number): Promise<void> {
  const { error } = await getSupabase().from('profiles').update({ anggaran_mingguan: anggaran }).eq('id', userId);
  if (error) throw new Error(error.message);
}
