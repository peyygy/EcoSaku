import { BATAS_PENGELUARAN_BESAR, BATAS_SALDO_MENIPIS } from '@/lib/finance/categories';
import { daysUntil, formatRupiah, todayISO } from '@/lib/utils/format';
import type { AppAlert, FinanceSummary } from '@/types';

export function isPengeluaranBesar(jumlah: number): boolean {
  return jumlah > BATAS_PENGELUARAN_BESAR;
}

export function buildFinanceAlerts(summary: FinanceSummary): AppAlert[] {
  const alerts: AppAlert[] = [];

  if (summary.uangSiapPakai < BATAS_SALDO_MENIPIS) {
    alerts.push({
      id: 'saldo-menipis',
      tone: 'warning',
      title: 'Saldo mulai menipis',
      message: `Uang siap pakai tinggal ${formatRupiah(Math.max(summary.uangSiapPakai, 0))}. Atur pengeluaran dengan bijak.`,
    });
  }

  if (summary.sisaAnggaranMinggu < 0) {
    alerts.push({
      id: 'anggaran-terlampaui',
      tone: 'danger',
      title: 'Anggaran minggu ini terlampaui',
      message: `Pengeluaranmu melebihi anggaran sebesar ${formatRupiah(Math.abs(summary.sisaAnggaranMinggu))}.`,
    });
  }

  if (summary.sisaAnggaranBulan < 0) {
    alerts.push({
      id: 'anggaran-bulan-terlampaui',
      tone: 'danger',
      title: 'Peringatan: anggaran bulanan terlampaui',
      message: `Pengeluaran bulan ini ${formatRupiah(summary.pengeluaranBulan)} sudah melewati batas ${formatRupiah(summary.anggaranBulanan)} sebesar ${formatRupiah(Math.abs(summary.sisaAnggaranBulan))}.`,
    });
  }

  for (const item of summary.tabungan) {
    if (item.jenis !== 'cicilan' || !item.jatuhTempo || item.terkunci >= item.target) continue;
    const sisa = daysUntil(item.jatuhTempo);
    const sisaBayar = formatRupiah(item.target - item.terkunci);
    if (sisa < 0) {
      alerts.push({
        id: `jatuh-tempo-${item.id}`,
        tone: 'danger',
        title: `${item.nama} sudah lewat jatuh tempo`,
        message: `Sisa pembayaran ${sisaBayar} belum lunas.`,
      });
    } else if (sisa <= 7) {
      alerts.push({
        id: `jatuh-tempo-${item.id}`,
        tone: 'warning',
        title: sisa === 0 ? `${item.nama} jatuh tempo hari ini` : `${item.nama} jatuh tempo ${sisa} hari lagi`,
        message: `Sisa pembayaran ${sisaBayar}. Pastikan dana sudah disiapkan.`,
      });
    }
  }

  return alerts;
}

export async function requestSystemNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  return Notification.requestPermission();
}

export function getSystemNotificationPermission(): NotificationPermission | 'unsupported' {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

export function sendDailySystemAlerts(alerts: AppAlert[]): void {
  if (getSystemNotificationPermission() !== 'granted') return;
  for (const alert of alerts) {
    if (alert.tone === 'info') continue;
    const storageKey = `ecosaku.alert.${alert.id}.${todayISO()}`;
    if (window.sessionStorage.getItem(storageKey)) continue;
    window.sessionStorage.setItem(storageKey, '1');
    new Notification(`EcoSaku: ${alert.title}`, { body: alert.message });
  }
}
