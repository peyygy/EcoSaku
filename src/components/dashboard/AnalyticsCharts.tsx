import { useMemo, useState } from 'react';
import { BarChart3, PieChart, TrendingDown, TrendingUp } from 'lucide-react';
import { cardClass } from '@/components/ui/styles';
import { formatRupiah, formatTanggal, todayISO } from '@/lib/utils/format';
import type { Transaksi } from '@/types';

interface AnalyticsChartsProps {
  transaksi: Transaksi[];
}

interface CategorySlice {
  label: string;
  total: number;
  color: string;
}

interface MonthPoint {
  key: string;
  label: string;
  masuk: number;
  keluar: number;
}

const PIE_COLORS = ['#2ECC71', '#20272F', '#F59E0B', '#EF4444', '#3B82F6', '#8B5CF6'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function parseTransactionDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function getRecentMonths(): MonthPoint[] {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      key: monthKey(date),
      label: MONTH_NAMES[date.getMonth()],
      masuk: 0,
      keluar: 0,
    };
  });
}

function formatTooltipDate(value: string): string {
  return formatTanggal(value);
}

export function AnalyticsCharts({ transaksi }: AnalyticsChartsProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showIncome, setShowIncome] = useState(false);

  const categorySlices = useMemo<CategorySlice[]>(() => {
    const totals = new Map<string, number>();
    transaksi.forEach((item) => {
      if (item.tipe !== 'pengeluaran' || item.tanggal !== todayISO()) return;
      totals.set(item.kategori, (totals.get(item.kategori) ?? 0) + item.jumlah);
    });
    return Array.from(totals.entries())
      .sort(([, first], [, second]) => second - first)
      .slice(0, 6)
      .map(([label, total], index) => ({ label, total, color: PIE_COLORS[index] }));
  }, [transaksi]);

  const months = useMemo<MonthPoint[]>(() => {
    const points = getRecentMonths();
    const byKey = new Map(points.map((point) => [point.key, point]));
    transaksi.forEach((item) => {
      const date = parseTransactionDate(item.tanggal);
      const point = byKey.get(monthKey(date));
      if (!point) return;
      if (item.tipe === 'pemasukan') point.masuk += item.jumlah;
      if (item.tipe === 'pengeluaran') point.keluar += item.jumlah;
    });
    return points;
  }, [transaksi]);

  const pieTotal = categorySlices.reduce((sum, item) => sum + item.total, 0);
  const pieGradient = useMemo(() => {
    if (pieTotal === 0) return '#E5E7EB 0 100%';
    let start = 0;
    return categorySlices
      .map((item) => {
        const end = start + (item.total / pieTotal) * 100;
        const segment = `${item.color} ${start}% ${end}%`;
        start = end;
        return segment;
      })
      .join(', ');
  }, [categorySlices, pieTotal]);

  const maxValue = Math.max(1, ...months.map((item) => Math.max(item.masuk, item.keluar)));
  const trendPoints = months.map((item, index) => ({
    x: 24 + index * 52,
    incomeY: 112 - (item.masuk / maxValue) * 82,
    expenseY: 112 - (item.keluar / maxValue) * 82,
  }));
  const incomePath = trendPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.incomeY}`).join(' ');
  const expensePath = trendPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.expenseY}`).join(' ');

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-mint-700">Insight</p>
          <h2 className="text-lg font-bold">Arus kas kamu</h2>
        </div>
        <p className="text-xs text-ink-muted">6 bulan terakhir</p>
      </div>

      <div className={`${cardClass} divide-y divide-gray-100`}>
        <div className="pb-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint-50 text-mint-700"><PieChart className="h-4 w-4" /></span>
                <h3 className="font-semibold">Pengeluaran harian</h3>
              </div>
              <p className="mt-1 text-xs text-ink-muted">Ketuk kategori untuk melihat rincian.</p>
            </div>
            <p className="text-sm font-bold">{formatRupiah(pieTotal)}</p>
          </div>

          <div className="mt-5 flex items-center gap-5">
            <div
              className="relative h-36 w-36 shrink-0 rounded-full transition-transform duration-300"
              style={{ background: `conic-gradient(${pieGradient})` }}
              aria-label="Grafik pengeluaran berdasarkan kategori"
            >
              <div className="absolute inset-5 flex items-center justify-center rounded-full bg-white text-center shadow-inner">
                <div>
                  <p className="text-[10px] text-ink-muted">Total</p>
                  <p className="text-sm font-bold">{formatRupiah(pieTotal)}</p>
                </div>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              {categorySlices.length === 0 && <p className="text-sm text-ink-muted">Belum ada pengeluaran hari ini.</p>}
              {categorySlices.map((item) => {
                const active = selectedCategory === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setSelectedCategory(active ? null : item.label)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1 text-left transition ${active ? 'bg-canvas' : 'hover:bg-canvas/70'}`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="truncate text-xs font-medium">{item.label}</span>
                    </span>
                    <span className="shrink-0 text-xs text-ink-muted">{Math.round((item.total / pieTotal) * 100)}%</span>
                  </button>
                );
              })}
            </div>
          </div>
          {selectedCategory && (
            <p className="mt-4 rounded-2xl bg-canvas px-3 py-2 text-xs text-ink-muted">
              <span className="font-semibold text-ink">{selectedCategory}:</span> {formatRupiah(categorySlices.find((item) => item.label === selectedCategory)?.total ?? 0)} hari ini.
            </p>
          )}
        </div>

        <div className="pt-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-ink"><BarChart3 className="h-4 w-4" /></span>
                <h3 className="font-semibold">Tren bulanan</h3>
              </div>
              <div className="mt-2 flex gap-4 text-xs">
                <button type="button" onClick={() => setShowIncome(false)} className={`flex items-center gap-1.5 ${!showIncome ? 'font-bold text-rose-600' : 'text-ink-muted'}`}><TrendingDown className="h-3.5 w-3.5" /> Pengeluaran</button>
                <button type="button" onClick={() => setShowIncome(true)} className={`flex items-center gap-1.5 ${showIncome ? 'font-bold text-mint-700' : 'text-ink-muted'}`}><TrendingUp className="h-3.5 w-3.5" /> Pemasukan</button>
              </div>
            </div>
            <p className="text-xs text-ink-muted">{formatRupiah(showIncome ? months.reduce((sum, item) => sum + item.masuk, 0) : months.reduce((sum, item) => sum + item.keluar, 0))}</p>
          </div>

          <div className="mt-4 overflow-hidden">
            <svg viewBox="0 0 290 140" className="h-auto w-full" role="img" aria-label="Grafik tren arus kas">
              <line x1="24" y1="112" x2="284" y2="112" stroke="#E5E7EB" strokeWidth="1" />
              <line x1="24" y1="71" x2="284" y2="71" stroke="#F0F1F3" strokeWidth="1" strokeDasharray="3 4" />
              <line x1="24" y1="30" x2="284" y2="30" stroke="#F0F1F3" strokeWidth="1" strokeDasharray="3 4" />
              <path d={showIncome ? incomePath : expensePath} fill="none" stroke={showIncome ? '#2ECC71' : '#EF4444'} strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
              {trendPoints.map((point, index) => {
                const value = showIncome ? months[index].masuk : months[index].keluar;
                const y = showIncome ? point.incomeY : point.expenseY;
                return (
                  <g key={months[index].key}>
                    <circle cx={point.x} cy={y} r="4" fill="white" stroke={showIncome ? '#2ECC71' : '#EF4444'} strokeWidth="2" />
                    <text x={point.x} y="132" textAnchor="middle" fontSize="9" fill="#6B7280">{months[index].label}</text>
                    <title>{`${months[index].label}: ${formatRupiah(value)}`}</title>
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="mt-1 text-[11px] text-ink-muted">Arahkan kursor ke titik grafik untuk melihat nominal per bulan.</p>
        </div>
      </div>
    </section>
  );
}
