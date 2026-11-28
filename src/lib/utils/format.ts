const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const tanggalFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatRupiah(nilai: number): string {
  return rupiahFormatter.format(nilai);
}

export function formatAngka(nilai: number): string {
  return new Intl.NumberFormat('id-ID').format(nilai);
}

export function formatTanggal(isoDate: string): string {
  return tanggalFormatter.format(parseISODate(isoDate));
}

export function parseRupiahInput(raw: string): number {
  const bersih = raw.replace(/[^\d]/g, '');
  return bersih === '' ? 0 : Number(bersih);
}

export function toISODate(date: Date): string {
  const tahun = date.getFullYear();
  const bulan = String(date.getMonth() + 1).padStart(2, '0');
  const hari = String(date.getDate()).padStart(2, '0');
  return `${tahun}-${bulan}-${hari}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function startOfMonthISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}

export function startOfWeekISO(): string {
  const now = new Date();
  const offset = (now.getDay() + 6) % 7;
  now.setDate(now.getDate() - offset);
  return toISODate(now);
}

export function daysUntil(isoDate: string): number {
  const target = parseISODate(isoDate).getTime();
  const today = parseISODate(todayISO()).getTime();
  return Math.round((target - today) / 86_400_000);
}

export function persentase(nilai: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((nilai / total) * 100);
}

function parseISODate(isoDate: string): Date {
  const [tahun, bulan, hari] = isoDate.split('-').map(Number);
  return new Date(tahun, bulan - 1, hari);
}
