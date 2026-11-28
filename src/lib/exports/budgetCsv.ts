import type { FinanceSummary, Transaksi } from '@/types';
import { formatRupiah } from '@/lib/utils/format';

function csvCell(value: string | number): string {
  const text = String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function currentMonthTransactions(transaksi: Transaksi[]): Transaksi[] {
  const now = new Date();
  return transaksi.filter((item) => {
    const [year, month] = item.tanggal.split('-').map(Number);
    return year === now.getFullYear() && month === now.getMonth() + 1;
  });
}

export function downloadMonthlyBudgetCsv(summary: FinanceSummary, transaksi: Transaksi[]): void {
  const current = currentMonthTransactions(transaksi);
  const rows: Array<Array<string | number>> = [
    ['EcoSaku - Ringkasan Anggaran Bulanan'],
    ['Periode', new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date())],
    [],
    ['Ringkasan', 'Nominal'],
    ['Pengeluaran bulan ini', formatRupiah(summary.pengeluaranBulan)],
    ['Batas anggaran bulanan', formatRupiah(summary.anggaranBulanan)],
    ['Sisa anggaran bulan ini', formatRupiah(summary.sisaAnggaranBulan)],
    ['Saldo terkini', formatRupiah(summary.saldo)],
    ['Uang siap pakai', formatRupiah(summary.uangSiapPakai)],
    [],
    ['Tanggal', 'Jenis', 'Kategori', 'Jumlah', 'Klasifikasi dana', 'Keterangan', 'Sumber'],
    ...current.map((item) => [
      item.tanggal,
      item.tipe,
      item.kategori,
      formatRupiah(item.jumlah),
      item.kelasDana,
      item.keterangan,
      item.sumber,
    ]),
  ];

  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ecosaku-anggaran-${new Date().toISOString().slice(0, 7)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
