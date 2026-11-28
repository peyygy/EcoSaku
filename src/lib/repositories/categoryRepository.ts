import { getSupabase } from '@/lib/db/client';
import type { CategoryType } from '@/types';

export interface CustomCategory { id: number; nama: string; }

export async function listCustomCategories(userId: string, tipe: CategoryType): Promise<CustomCategory[]> {
  const { data, error } = await getSupabase()
    .from('custom_categories')
    .select('id,nama')
    .eq('user_id', userId)
    .eq('tipe', tipe)
    .order('id');
  if (error) throw new Error(error.message);
  return data.map((item) => ({ id: item.id, nama: item.nama }));
}

export async function addCustomCategory(userId: string, tipe: CategoryType, nama: string): Promise<CustomCategory> {
  const trimmed = nama.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2 || trimmed.length > 30) throw new Error('Nama kategori harus 2 sampai 30 karakter.');
  const { data, error } = await getSupabase()
    .from('custom_categories')
    .insert({ user_id: userId, tipe, nama: trimmed })
    .select('id,nama')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteCustomCategory(userId: string, categoryId: number): Promise<void> {
  const { error } = await getSupabase()
    .from('custom_categories')
    .delete()
    .eq('user_id', userId)
    .eq('id', categoryId);
  if (error) throw new Error(error.message);
}
