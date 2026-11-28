import type { KelasDana, TipeTransaksi } from '@/types';

export const KATEGORI_PEMASUKAN = ['Uang saku', 'Beasiswa', 'Kiriman orang tua', 'Lainnya'] as const;
export const KATEGORI_PENGELUARAN = ['Makan', 'Transportasi', 'UKT', 'Kos', 'Pulsa & internet', 'Belanja', 'Lainnya'] as const;
export const KATEGORI_MUTASI = ['Transfer antar dompet'] as const;

export const KATEGORI_BY_TIPE: Record<TipeTransaksi, readonly string[]> = {
  pemasukan: KATEGORI_PEMASUKAN,
  pengeluaran: KATEGORI_PENGELUARAN,
  mutasi: KATEGORI_MUTASI,
};

export const KELAS_LABEL: Record<KelasDana, string> = {
  pribadi: 'Uang pribadi',
  titipan: 'Uang titipan',
  modal_bisnis: 'Modal bisnis',
  mutasi_internal: 'Mutasi internal',
};

export const KELAS_PILIHAN: Record<'pemasukan' | 'pengeluaran', KelasDana[]> = {
  pemasukan: ['pribadi', 'titipan', 'modal_bisnis'],
  pengeluaran: ['pribadi', 'titipan', 'modal_bisnis'],
};

export const BATAS_PENGELUARAN_BESAR = 500_000;
export const BATAS_SALDO_MENIPIS = 100_000;
export const JUMLAH_MAKSIMAL = 100_000_000;
