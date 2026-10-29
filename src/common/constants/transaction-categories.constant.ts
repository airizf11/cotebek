// cotebek/src/common/constants/transaction-categories.constant.ts

// Kelompok kategori transaksi yang dipakai laporan.
// Kategori baru cukup ditambahkan di file ini.

// Uang yang hanya "lewat" (modal pemilik, pinjaman):
// bukan pemasukan dan bukan pengeluaran.
export const PASS_THROUGH_IN = ['FUND_IN', 'LOAN_IN'] as const;
export const PASS_THROUGH_OUT = ['FUND_OUT', 'LOAN_OUT'] as const;

// Uang keluar yang bukan biaya operasional: pinjaman/modal pemilik, refund,
// pembelian stok (jadi biaya lewat HPP), dan pembelian aset (lewat penyusutan).
export const NON_OPERATING_OUT = [
  ...PASS_THROUGH_OUT,
  'ADJUSTMENT',
  'INVENTORY_PURCHASE',
  'CAPEX',
] as const;

// Uang masuk yang bukan pemasukan.
export const NON_INCOME_IN = [...PASS_THROUGH_IN, 'ADJUSTMENT'] as const;
