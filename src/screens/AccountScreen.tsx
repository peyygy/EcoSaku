import { useState, type FormEvent } from 'react';
import { Bell, LogOut } from 'lucide-react';
import { cardClass, inputClass, primaryButtonClass } from '@/components/ui/styles';
import { useAuth } from '@/context/AuthContext';
import { formatRupiah, parseRupiahInput } from '@/lib/utils/format';
import { getSystemNotificationPermission, requestSystemNotificationPermission } from '@/lib/notifications/alerts';

export function AccountScreen() {
  const { user, logout, setAnggaranMingguan } = useAuth();
  const [anggaran, setAnggaran] = useState(String(user?.anggaranMingguan ?? ''));
  const [pesan, setPesan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [izin, setIzin] = useState(getSystemNotificationPermission());
  const [busy, setBusy] = useState(false);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    const nilai = parseRupiahInput(anggaran);
    setPesan(null);
    if (nilai <= 0) {
      setError('Anggaran mingguan harus lebih dari nol.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await setAnggaranMingguan(nilai);
      setPesan('Anggaran mingguan disimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan anggaran.');
    } finally {
      setBusy(false);
    }
  }

  async function handleIzin() {
    setIzin(await requestSystemNotificationPermission());
  }

  return (
    <div className="mx-auto max-w-md space-y-5 px-4 pb-32 pt-8">
      <header>
        <p className="text-sm text-ink-muted">Pengaturan</p>
        <h1 className="text-xl font-bold">Akun saya</h1>
      </header>

      <div className={cardClass}>
        <p className="font-semibold">{user?.nama}</p>
        <p className="text-sm text-ink-muted">{user?.email}</p>
      </div>

      <form onSubmit={handleSave} className={`${cardClass} space-y-4`}>
        <div>
          <h2 className="font-semibold">Anggaran mingguan</h2>
          <p className="mt-1 text-xs text-ink-muted">Saat ini {formatRupiah(user?.anggaranMingguan ?? 0)} per minggu.</p>
        </div>
        <input className={inputClass} inputMode="numeric" value={anggaran} onChange={(e) => setAnggaran(e.target.value)} placeholder="Contoh: 500000" />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        {pesan && <p className="text-sm text-mint-700">{pesan}</p>}
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          Simpan anggaran
        </button>
      </form>

      <div className={`${cardClass} flex items-center justify-between gap-3`}>
        <div className="flex items-center gap-3">
          <Bell className="h-5 w-5 text-ink-muted" aria-hidden />
          <div>
            <p className="text-sm font-semibold">Notifikasi perangkat</p>
            <p className="text-xs text-ink-muted">
              {izin === 'granted' ? 'Aktif' : izin === 'denied' ? 'Diblokir di browser' : izin === 'unsupported' ? 'Tidak didukung' : 'Belum diaktifkan'}
            </p>
          </div>
        </div>
        {izin === 'default' && (
          <button type="button" onClick={() => void handleIzin()} className="scale-press rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white">
            Aktifkan
          </button>
        )}
      </div>

      <button type="button" onClick={logout} className="scale-press flex w-full items-center justify-center gap-2 rounded-full border border-gray-200 bg-white py-3 text-sm font-semibold text-rose-600">
        <LogOut className="h-4 w-4" aria-hidden />
        Keluar
      </button>
    </div>
  );
}
