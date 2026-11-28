# Menyiapkan Supabase

## 1. Buat proyek dan jalankan skema

1. Buat proyek di Supabase.
2. Buka **SQL Editor**, lalu jalankan seluruh isi `supabase/migrations/20261128000000_initial_schema.sql`.
3. Migration membuat tabel aplikasi, kebijakan Row Level Security, profil dan dompet awal saat pengguna mendaftar, serta fungsi database untuk operasi transaksi.

Untuk deployment otomatis, project Supabase terhubung ke repo GitHub dengan branch produksi `main`. `supabase/config.toml` memetakan branch tersebut ke project ini. Push commit baru ke `main` agar integrasi menerapkan migration yang belum dijalankan; perubahan yang sudah ada sebelum deployment diaktifkan tidak selalu diterapkan secara otomatis. Setelah deployment, verifikasi tabel dan riwayat migration di dashboard sebelum menjalankan SQL secara manual.

## 2. Dukungan sinkronisasi provider (opsional)

Setelah migration awal, jalankan `supabase/migrations/20261128151400_add_provider_sync_support.sql` untuk menambahkan metadata koneksi bank/e-wallet, riwayat saldo dompet, dan log sinkronisasi yang sesuai dengan tabel EcoSaku (`balance_places` dan `transactions`).

Pemetaan dari rancangan Spend Money: `profiles` tetap digunakan; rekening dipetakan ke `balance_places`; kategori tetap memakai `custom_categories` dan `transactions.kategori`; transaksi tetap memakai tabel `transactions` dan pencatatan e-wallet memakai `ewallet_transaksi`; riwayat saldo memakai `balance_place_snapshots`.

Migration ini tidak menyimpan token akses, memanggil API bank, atau menjalankan sinkronisasi rekening asli. Operasi tulis untuk koneksi provider dan log sinkronisasi dibatasi ke `service_role`; jangan pernah memakai kunci tersebut di aplikasi browser. Fungsi sandbox pada bagian berikut hanya menguji permintaan dengan akun dummy, bukan melakukan sinkronisasi data rekening pengguna.

## 3. Tes Brankas Statement sandbox

EcoSaku menggunakan Vite, React, dan Supabase. Fungsi `supabase/functions/brankas-sandbox` menjalankan tes server-side ke endpoint Statement sandbox Brankas menggunakan bank dummy `DUMMY_BANK_PERSONAL`; fungsi ini tidak menerima kredensial bank dari browser dan tidak menghubungkan rekening atau e-wallet asli.

Untuk mengaktifkannya:

1. Buat API key sandbox di dashboard Brankas dengan izin produk **Statement**.
2. Tambahkan key tersebut di Supabase **Edge Functions > Secrets** dengan nama `BRANKAS_API_KEY`. Jangan masukkan key ke `.env.local`, kode frontend, atau GitHub.
3. Pastikan fungsi `brankas-sandbox` sudah ter-deploy melalui integrasi GitHub. Tombol **Uji akun dummy** di layar E-Wallet hanya mengirim permintaan statement ke akun contoh sandbox.

Dokumentasi Brankas yang tersedia menunjukkan akun dummy sandbox; dukungan rekening pribadi GoPay, OVO, DANA, ShopeePay, SeaBank, Jago, dan BSI perlu dikonfirmasi ke Brankas. Jangan meminta atau mengirim PIN, kata sandi, maupun OTP rekening. Tes sandbox belum berarti akun nyata dapat disambungkan.

## 4. Hubungkan aplikasi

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
