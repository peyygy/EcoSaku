import { getDanaTerkunci, listTabungan } from '@/lib/repositories/savingsRepository';
import { getSaldoTotals } from '@/lib/repositories/transactionRepository';
import { startOfMonthISO, startOfWeekISO } from '@/lib/utils/format';
import type { FinanceSummary, UserAccount } from '@/types';

export async function loadFinanceSummary(user: UserAccount): Promise<FinanceSummary> {
  const [totals, danaTerkunci, tabungan] = await Promise.all([
    getSaldoTotals(user.id, startOfWeekISO(), startOfMonthISO()),
    getDanaTerkunci(user.id),
    listTabungan(user.id),
  ]);

  const saldo = totals.danaPribadi + totals.danaTitipan + totals.danaModalBisnis;
  const uangSiapPakai = totals.danaPribadi - danaTerkunci;

  return {
    saldo,
    danaPribadi: totals.danaPribadi,
    danaTitipan: totals.danaTitipan,
    danaModalBisnis: totals.danaModalBisnis,
    danaTerkunci,
    uangSiapPakai,
    anggaranMingguan: user.anggaranMingguan,
    pengeluaranMinggu: totals.pengeluaranMinggu,
    pengeluaranBulan: totals.pengeluaranBulan,
    anggaranBulanan: user.anggaranMingguan * 4,
    sisaAnggaranBulan: user.anggaranMingguan * 4 - totals.pengeluaranBulan,
    sisaAnggaranMinggu: user.anggaranMingguan - totals.pengeluaranMinggu,
    tabungan,
  };
}
