import { useState, type FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import { inputClass, primaryButtonClass } from '@/components/ui/styles';

export function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({ nama, email, password, konfirmasiPassword: konfirmasi });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <div className="fade-up rounded-card bg-white p-6 shadow-soft">
        <div className="mb-6 flex items-center gap-3">
          <img src="/images/ecosaku_logo.jpg" alt="Logo EcoSaku" className="h-14 w-14 rounded-2xl object-cover shadow-soft" />
          <div>
            <h1 className="text-xl font-bold text-brand-charcoal">EcoSaku</h1>
            <p className="text-sm text-ink-muted">Kelola uang saku dengan tenang</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <input className={inputClass} placeholder="Nama lengkap" value={nama} onChange={(e) => setNama(e.target.value)} />
          )}
          <input className={inputClass} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={inputClass} type="password" placeholder="Kata sandi" value={password} onChange={(e) => setPassword(e.target.value)} />
          {mode === 'register' && (
            <input className={inputClass} type="password" placeholder="Ulangi kata sandi" value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} />
          )}
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button type="submit" disabled={busy} className={primaryButtonClass}>
            {busy ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Daftar'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError(null);
          }}
          className="mt-4 w-full text-sm font-medium text-ink-muted hover:text-ink"
        >
          {mode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}
        </button>
      </div>
    </div>
  );
}
