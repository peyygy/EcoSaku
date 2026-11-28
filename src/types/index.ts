export type TipeTransaksi = 'pemasukan' | 'pengeluaran' | 'mutasi';
export type CategoryType = TipeTransaksi | 'ewallet';
export type KelasDana = 'pribadi' | 'titipan' | 'modal_bisnis' | 'mutasi_internal';
export type SumberTransaksi = 'manual' | 'ewallet';
export type EWalletProvider = 'GOPAY' | 'OVO' | 'DANA' | 'SHOPEEPAY';
export type JenisTabungan = 'harian' | 'cicilan' | 'fleksibel';
export interface UserAccount { id: string; nama: string; email: string; anggaranMingguan: number; }
export interface Transaksi { id: number; tipe: TipeTransaksi; kategori: string; jumlah: number; kelasDana: KelasDana; keterangan: string; sumber: SumberTransaksi; tanggal: string; balancePlaceId?: number | null; balancePlaceName?: string | null; toBalancePlaceId?: number | null; toBalancePlaceName?: string | null; }
export interface BalancePlace { id: number; nama: string; saldo: number; }
export interface NewBalancePlace { nama: string; saldo: number; }
export interface NewTransaksi { tipe: TipeTransaksi; kategori: string; jumlah: number; kelasDana: KelasDana; keterangan: string; sumber: SumberTransaksi; tanggal: string; balancePlaceId?: number | null; toBalancePlaceId?: number | null; }
export interface Tabungan { id: number; nama: string; jenis: JenisTabungan; target: number; nominalHarian: number; jatuhTempo: string | null; terkunci: number; }
export interface NewTabungan { nama: string; jenis: JenisTabungan; target: number; nominalHarian: number; jatuhTempo: string | null; }
export interface EWalletLog { id: number; provider: EWalletProvider; kategori: string; arah: 'masuk' | 'keluar'; jumlah: number; pihak: string; referensi: string; tanggal: string; }
export interface SaldoTotals { danaPribadi: number; danaTitipan: number; danaModalBisnis: number; pengeluaranMinggu: number; pengeluaranBulan: number; }
export interface FinanceSummary { saldo: number; danaPribadi: number; danaTitipan: number; danaModalBisnis: number; danaTerkunci: number; uangSiapPakai: number; anggaranMingguan: number; pengeluaranMinggu: number; pengeluaranBulan: number; anggaranBulanan: number; sisaAnggaranBulan: number; sisaAnggaranMinggu: number; tabungan: Tabungan[]; }
export interface AppAlert { id: string; tone: 'warning' | 'danger' | 'info'; title: string; message: string; }
export interface CategoryBudget { id: number; kategori: string; nominal: number; bulan: string; }
export interface BillReminder { id: number; nama: string; nominal: number; jatuhTempo: string; frekuensi: 'bulanan' | 'mingguan' | 'sekali'; lunas: boolean; }
export interface FinancialNote { id: number; judul: string; isi: string; tanggal: string; }
export interface DebtRecord { id: number; tipe: 'utang' | 'piutang'; pihak: string; nominal: number; tersisa: number; jatuhTempo: string | null; status: 'aktif' | 'lunas'; keterangan: string; }
export interface CurrencyAccount { code: string; nama: string; simbol: string; kursToIdr: number; }
