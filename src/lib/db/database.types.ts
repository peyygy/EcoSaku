export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: [];
};

type Generated<Row, Keys extends keyof Row> = Omit<Row, Keys> & Partial<Pick<Row, Keys>>;

export interface Database {
  public: {
    Tables: {
      profiles: Table<
        { id: string; nama: string; email: string; anggaran_mingguan: number; created_at: string },
        Generated<{ id: string; nama: string; email: string; anggaran_mingguan: number; created_at: string }, 'created_at'>
      >;
      balance_places: Table<
        { id: number; user_id: string; nama: string; saldo: number; created_at: string; provider_connection_id: number | null },
        Generated<{ id: number; user_id: string; nama: string; saldo: number; created_at: string; provider_connection_id: number | null }, 'id' | 'created_at' | 'provider_connection_id'>
      >;
      provider_connections: Table<
        { id: number; user_id: string; provider_name: string; provider_type: string; connection_status: string; last_authorized_at: string | null; created_at: string; updated_at: string },
        Generated<{ id: number; user_id: string; provider_name: string; provider_type: string; connection_status: string; last_authorized_at: string | null; created_at: string; updated_at: string }, 'id' | 'connection_status' | 'last_authorized_at' | 'created_at' | 'updated_at'>
      >;
      balance_place_snapshots: Table<
        { id: number; balance_place_id: number | null; user_id: string; saldo: number; recorded_at: string },
        Generated<{ id: number; balance_place_id: number | null; user_id: string; saldo: number; recorded_at: string }, 'id' | 'balance_place_id' | 'recorded_at'>
      >;
      provider_sync_logs: Table<
        { id: number; user_id: string; provider_connection_id: number | null; balance_place_id: number | null; sync_type: string; sync_status: string; records_received: number; records_inserted: number; error_code: string | null; started_at: string; finished_at: string | null },
        Generated<{ id: number; user_id: string; provider_connection_id: number | null; balance_place_id: number | null; sync_type: string; sync_status: string; records_received: number; records_inserted: number; error_code: string | null; started_at: string; finished_at: string | null }, 'id' | 'provider_connection_id' | 'balance_place_id' | 'sync_status' | 'records_received' | 'records_inserted' | 'error_code' | 'started_at' | 'finished_at'>
      >;
      transactions: Table<
        { id: number; user_id: string; tipe: string; kategori: string; jumlah: number; kelas_dana: string; keterangan: string; sumber: string; tanggal: string; balance_place_id: number | null; to_balance_place_id: number | null },
        Generated<{ id: number; user_id: string; tipe: string; kategori: string; jumlah: number; kelas_dana: string; keterangan: string; sumber: string; tanggal: string; balance_place_id: number | null; to_balance_place_id: number | null }, 'id'>
      >;
      tabungan: Table<
        { id: number; user_id: string; nama: string; jenis: string; target: number; nominal_harian: number; jatuh_tempo: string | null },
        Generated<{ id: number; user_id: string; nama: string; jenis: string; target: number; nominal_harian: number; jatuh_tempo: string | null }, 'id'>
      >;
      tabungan_setoran: Table<
        { id: number; user_id: string; tabungan_id: number; jumlah: number; tanggal: string },
        Generated<{ id: number; user_id: string; tabungan_id: number; jumlah: number; tanggal: string }, 'id'>
      >;
      tabungan_penarikan: Table<
        { id: number; user_id: string; tabungan_id: number; jumlah: number; tanggal: string },
        Generated<{ id: number; user_id: string; tabungan_id: number; jumlah: number; tanggal: string }, 'id'>
      >;
      custom_categories: Table<
        { id: number; user_id: string; tipe: string; nama: string; created_at: string },
        Generated<{ id: number; user_id: string; tipe: string; nama: string; created_at: string }, 'id' | 'created_at'>
      >;
      ewallet_transaksi: Table<
        { id: number; user_id: string; provider: string; kategori: string; arah: string; jumlah: number; pihak: string; referensi: string; teks_asli: string; tanggal: string; transaksi_id: number | null },
        Generated<{ id: number; user_id: string; provider: string; kategori: string; arah: string; jumlah: number; pihak: string; referensi: string; teks_asli: string; tanggal: string; transaksi_id: number | null }, 'id'>
      >;
      category_budgets: Table<
        { id: number; user_id: string; kategori: string; nominal: number; bulan: string },
        Generated<{ id: number; user_id: string; kategori: string; nominal: number; bulan: string }, 'id'>
      >;
      bill_reminders: Table<
        { id: number; user_id: string; nama: string; nominal: number; jatuh_tempo: string; frekuensi: string; lunas: boolean },
        Generated<{ id: number; user_id: string; nama: string; nominal: number; jatuh_tempo: string; frekuensi: string; lunas: boolean }, 'id' | 'lunas'>
      >;
      financial_notes: Table<
        { id: number; user_id: string; judul: string; isi: string; tanggal: string },
        Generated<{ id: number; user_id: string; judul: string; isi: string; tanggal: string }, 'id'>
      >;
      debt_records: Table<
        { id: number; user_id: string; tipe: string; pihak: string; nominal: number; tersisa: number; jatuh_tempo: string | null; status: string; keterangan: string },
        Generated<{ id: number; user_id: string; tipe: string; pihak: string; nominal: number; tersisa: number; jatuh_tempo: string | null; status: string; keterangan: string }, 'id'>
      >;
      currency_accounts: Table<
        { id: number; user_id: string; code: string; nama: string; simbol: string; kurs_to_idr: number },
        Generated<{ id: number; user_id: string; code: string; nama: string; simbol: string; kurs_to_idr: number }, 'id'>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      record_transaction: {
        Args: { p_tipe: string; p_kategori: string; p_jumlah: number; p_kelas_dana: string; p_keterangan: string; p_sumber: string; p_tanggal: string; p_balance_place_id: number | null; p_to_balance_place_id: number | null; p_ewallet: Json | null };
        Returns: number;
      };
      create_balance_place_with_opening_balance: {
        Args: { p_nama: string; p_saldo: number };
        Returns: { id: number; nama: string; saldo: number }[];
      };
      delete_transaction: { Args: { p_id: number }; Returns: undefined };
      delete_transactions_for_month: { Args: { p_month: string }; Returns: undefined };
      delete_ewallet_log: { Args: { p_id: number }; Returns: undefined };
      delete_balance_place: { Args: { p_id: number }; Returns: undefined };
      settle_debt: { Args: { p_id: number; p_amount: number }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
