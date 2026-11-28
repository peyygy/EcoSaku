import { getSupabase } from '@/lib/db/client';
import { findUserById } from '@/lib/repositories/userRepository';
import type { UserAccount } from '@/types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface RegisterInput {
  nama: string;
  email: string;
  password: string;
  konfirmasiPassword: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export async function registerAccount(input: RegisterInput): Promise<UserAccount> {
  const nama = input.nama.trim().replace(/\s+/g, ' ');
  const email = input.email.trim().toLowerCase();

  if (nama.length < 3 || nama.length > 60) throw new Error('Nama lengkap harus 3 sampai 60 karakter.');
  if (!EMAIL_PATTERN.test(email)) throw new Error('Format email belum valid.');
  if (input.password.length < 6) throw new Error('Kata sandi minimal 6 karakter.');
  if (input.password !== input.konfirmasiPassword) throw new Error('Konfirmasi kata sandi tidak sama.');

  const { data, error } = await getSupabase().auth.signUp({
    email,
    password: input.password,
    options: { data: { nama } },
  });
  if (error) throw new Error(error.message);
  if (!data.session || !data.user) {
    throw new Error('Akun berhasil dibuat. Verifikasi email Anda, lalu masuk kembali.');
  }
  const account = await findUserById(data.user.id);
  if (!account) throw new Error('Profil belum tersedia. Coba masuk kembali setelah beberapa saat.');
  return account;
}

export async function loginAccount(input: LoginInput): Promise<UserAccount> {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email) || input.password.length === 0) {
    throw new Error('Email atau kata sandi tidak valid.');
  }
  const { data, error } = await getSupabase().auth.signInWithPassword({ email, password: input.password });
  if (error) throw new Error(error.message);
  const account = await findUserById(data.user.id);
  if (!account) throw new Error('Profil pengguna tidak ditemukan.');
  return account;
}

export async function restoreAccount(): Promise<UserAccount | null> {
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw new Error(error.message);
  if (!data.session) return null;
  return findUserById(data.session.user.id);
}
