# Menyiapkan Supabase

## 1. Buat proyek dan jalankan skema

1. Buat proyek di Supabase.
2. Buka **SQL Editor**, lalu jalankan seluruh isi `supabase/migrations/20261128000000_initial_schema.sql`.
3. Migration membuat tabel aplikasi, kebijakan Row Level Security, profil dan dompet awal saat pengguna mendaftar, serta fungsi database untuk operasi transaksi.

## 2. Hubungkan aplikasi

1. Salin `.env.example` menjadi `.env.local`.
2. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari pengaturan API proyek Supabase.
3. Jangan menaruh `service_role` key di aplikasi web atau di file yang dikomit.

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Jalankan aplikasi dengan `npm install` lalu `npm run dev`. Akun pengguna dibuat melalui Supabase Auth. Jika konfirmasi email aktif, pengguna perlu memverifikasi email sebelum masuk.

## Catatan data lama

Data yang tersimpan di browser melalui PGlite tidak otomatis disalin ke Supabase. Migration ini hanya membuat struktur database baru; ekspor dan impor data lama perlu dilakukan secara terpisah.
