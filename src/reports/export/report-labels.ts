// cotebek/src/reports/export/report-labels.ts
import type { ReportLang } from './report-table.types';

export const LABELS = {
  id: {
    metaName: 'Nama',
    metaAddress: 'Alamat',
    metaPeriod: 'Periode',
    metaGenerated: 'Waktu Generate',
    salesTitle: 'Laporan Omset',
    invoice: 'No_Invoice',
    date: 'Tanggal',
    customer: 'Customer',
    subTotal: 'subTotal',
    discount: 'Diskon',
    total: 'Total',
    payment: 'Pembayaran',
    paid: 'Lunas',
    unpaid: 'Belum Lunas',
    noName: 'Tanpa nama',

    // expens
    expenseTitle: 'Laporan Pengeluaran',
    category: 'Kategori',
    description: 'Keterangan',
    inputBy: 'Diinput_Oleh',

    // incom
    incomeTitle: 'Laporan Pendapatan',
    paymentDate: 'Tanggal_Pembayaran',
    entryDate: 'Tanggal_Masuk',
    paidAmount: 'TotalBayar',
    receivedBy: 'Diterima_Oleh',
    method: 'Metode',
    paymentStatus: 'Status_Bayar',

    // note
    salesNote:
      'Nilai semua order berdasarkan tanggal order, termasuk yang belum dibayar. Order yang dibatalkan tidak dihitung.',
    incomeNote:
      'Uang yang diterima berdasarkan tanggal pembayaran, termasuk order dari periode sebelumnya.',
    expenseNote:
      'Semua uang yang keluar berdasarkan tanggal transaksi, termasuk pembelian stok dan aset. Refund pembatalan order tidak termasuk.',

    // sumary
    summaryTitle: 'Ringkasan',
    summaryNote:
      'Ringkasan dari laporan Omset, Pendapatan, dan Pengeluaran pada periode ini.',
    item: 'Pos',
    amount: 'Jumlah',
    explanation: 'Penjelasan',
    sumSales: 'Omset',
    sumIncome: 'Pendapatan',
    sumExpense: 'Pengeluaran',
    sumCashDiff: 'Selisih Kas',
    sumUnpaid: 'Belum Dibayar',
    sumSalesDesc: 'Nilai semua order berdasarkan tanggal order',
    sumIncomeDesc: 'Uang yang diterima berdasarkan tanggal pembayaran',
    sumExpenseDesc: 'Uang yang keluar berdasarkan tanggal transaksi',
    sumCashDiffDesc: 'Pendapatan dikurangi Pengeluaran',
    sumUnpaidDesc: 'Order periode ini yang belum dibayar saat laporan dibuat',
    currentPeriod: 'Periode Ini',
    previousPeriod: 'Periode Sebelumnya',
    difference: 'Selisih',
    change: 'Perubahan',
    comparedWith: 'Dibandingkan dengan periode',

    // depresiasi
    depreciationTitle: 'Laporan Penyusutan Aset',
    depreciationNote:
      'Penyusutan aset yang dihitung untuk periode ini, berdasarkan harga beli dan umur pakai.',
    assetName: 'Nama_Aset',
    purchaseDate: 'Tanggal_Beli',
    purchaseCost: 'Harga_Beli',
    usefulLife: 'Umur_Pakai_Bulan',
    depreciationPeriod: 'Penyusutan_Periode_Ini',

    // labarugi
    profitLossTitle: 'Laporan Laba Rugi',
    profitLossNote:
      'Untung usaha pada periode ini: omset dikurangi modal bahan (HPP), biaya operasional, dan penyusutan. Pembelian stok, pembelian aset, dan modal keluar tidak dihitung sebagai biaya.',
    plCogs: 'HPP (Modal Bahan)',
    plCogsDesc: 'Modal bahan untuk order yang terjual',
    plGross: 'Laba Kotor',
    plGrossDesc: 'Omset dikurangi HPP',
    plOpex: 'Biaya Operasional',
    plOpexDesc:
      'Biaya menjalankan usaha, di luar pembelian stok, pembelian aset, dan modal keluar',
    plDep: 'Penyusutan',
    plDepDesc: 'Penyusutan aset pada periode ini',
    plNet: 'Laba Bersih',
    plNetDesc: 'Laba Kotor dikurangi Biaya Operasional dan Penyusutan',
    plCogsWarning:
      'Perhatian: ada pembelian stok pada periode ini tetapi HPP bernilai 0. Kemungkinan modal per item belum diisi, sehingga laba bisa terlihat lebih besar dari sebenarnya.',

    // paymetod
    paymentMethodsTitle: 'Laporan Metode Pembayaran',
    paymentMethodsNote:
      'Semua uang masuk dan keluar yang sudah dibayar, dikelompokkan per metode pembayaran. Refund pembatalan ikut dihitung karena uangnya benar-benar keluar.',
    unknownMethod: 'Tidak diketahui',
    countIn: 'Transaksi_Masuk',
    amountIn: 'Uang_Masuk',
    countOut: 'Transaksi_Keluar',
    amountOut: 'Uang_Keluar',

    // topitem
    topItemsTitle: 'Laporan Item Terlaris',
    topItemsNote:
      'Item yang terjual pada periode ini (order yang tidak dibatalkan), diurutkan dari jumlah terbanyak. Nilai dihitung sebelum diskon order, jadi totalnya bisa lebih besar dari Omset.',
    rank: 'Peringkat',
    itemName: 'Nama_Item',
    qtySold: 'Jumlah_Terjual',
    unit: 'Satuan',
    itemRevenue: 'Nilai_Penjualan',
    share: 'Porsi',

    // ledger
    ledgerTitle: 'Buku Kas',
    ledgerNote:
      'Semua uang masuk dan keluar yang sudah dibayar, urut berdasarkan waktu. Mencakup penjualan, pengeluaran, modal masuk/keluar, dan refund.',
    txNumber: 'No_Transaksi',
  },
  en: {
    metaName: 'Name',
    metaAddress: 'Address',
    metaPeriod: 'Period',
    metaGenerated: 'Generated At',
    salesTitle: 'Sales Report',
    invoice: 'Invoice_No',
    date: 'Date',
    customer: 'Customer',
    subTotal: 'SubTotal',
    discount: 'Discount',
    total: 'Total',
    payment: 'Payment',
    paid: 'Paid',
    unpaid: 'Unpaid',
    noName: 'No name',
    expenseTitle: 'Expense Report',
    category: 'Category',
    description: 'Description',
    inputBy: 'Input_By',
    incomeTitle: 'Income Report',
    paymentDate: 'Payment_Date',
    entryDate: 'Order_Date',
    paidAmount: 'Amount_Paid',
    receivedBy: 'Received_By',
    method: 'Method',
    paymentStatus: 'Payment_Status',
    salesNote:
      'Value of all orders by order date, including unpaid ones. Cancelled orders are excluded.',
    incomeNote:
      'Money received by payment date, including orders from earlier periods.',
    expenseNote:
      'All money paid out by transaction date, including stock and asset purchases. Order cancellation refunds are excluded.',
    summaryTitle: 'Summary',
    summaryNote:
      'Summary of the Sales, Income, and Expense reports for this period.',
    item: 'Item',
    amount: 'Amount',
    explanation: 'Explanation',
    sumSales: 'Sales',
    sumIncome: 'Income',
    sumExpense: 'Expense',
    sumCashDiff: 'Net Cash',
    sumUnpaid: 'Unpaid',
    sumSalesDesc: 'Value of all orders by order date',
    sumIncomeDesc: 'Money received by payment date',
    sumExpenseDesc: 'Money paid out by transaction date',
    sumCashDiffDesc: 'Income minus Expense',
    sumUnpaidDesc: 'Orders of this period that are unpaid as of report time',
    currentPeriod: 'This Period',
    previousPeriod: 'Previous Period',
    difference: 'Difference',
    change: 'Change',
    comparedWith: 'Compared with period',
    depreciationTitle: 'Asset Depreciation Report',
    depreciationNote:
      'Asset depreciation calculated for this period, based on purchase cost and useful life.',
    assetName: 'Asset_Name',
    purchaseDate: 'Purchase_Date',
    purchaseCost: 'Purchase_Cost',
    usefulLife: 'Useful_Life_Months',
    depreciationPeriod: 'Depreciation_This_Period',

    // profit loss
    profitLossTitle: 'Profit and Loss Report',
    profitLossNote:
      'Business profit for this period: sales minus cost of goods (COGS), operating expenses, and depreciation. Stock purchases, asset purchases, and owner withdrawals are not counted as expenses.',
    plCogs: 'COGS (Cost of Goods)',
    plCogsDesc: 'Cost of materials for orders sold',
    plGross: 'Gross Profit',
    plGrossDesc: 'Sales minus COGS',
    plOpex: 'Operating Expenses',
    plOpexDesc:
      'Cost of running the business, excluding stock purchases, asset purchases, and owner withdrawals',
    plDep: 'Depreciation',
    plDepDesc: 'Asset depreciation for this period',
    plNet: 'Net Profit',
    plNetDesc: 'Gross Profit minus Operating Expenses and Depreciation',
    plCogsWarning:
      'Warning: stock was purchased in this period but COGS is 0. Item cost may not be filled in, so profit may look higher than it really is.',

    // paymetod
    paymentMethodsTitle: 'Payment Methods Report',
    paymentMethodsNote:
      'All paid money in and out, grouped by payment method. Order cancellation refunds are included because the money actually left.',
    unknownMethod: 'Unknown',
    countIn: 'Incoming_Count',
    amountIn: 'Money_In',
    countOut: 'Outgoing_Count',
    amountOut: 'Money_Out',

    // topitem
    topItemsTitle: 'Top Items Report',
    topItemsNote:
      'Items sold in this period (non-cancelled orders), sorted by quantity. Values are before order discounts, so the total can exceed Sales.',
    rank: 'Rank',
    itemName: 'Item_Name',
    qtySold: 'Qty_Sold',
    unit: 'Unit',
    itemRevenue: 'Sales_Value',
    share: 'Share',

    // ledger
    ledgerTitle: 'Cash Ledger',
    ledgerNote:
      'All paid money in and out, in time order. Includes sales, expenses, funds in/out, and refunds.',
    txNumber: 'Transaction_No',
  },
} as const;

export type LabelKey = keyof (typeof LABELS)['id'];

export function t(lang: ReportLang, key: LabelKey): string {
  return LABELS[lang][key];
}

const CATEGORY_LABELS: Record<ReportLang, Record<string, string>> = {
  id: {
    SALES: 'Penjualan',
    EXPENSE: 'Operasional',
    CAPEX: 'Aset/Modal',
    ADJUSTMENT: 'Penyesuaian',
    FUND_OUT: 'Modal Keluar',
    OTHER: 'Lainnya',
    INVENTORY_PURCHASE: 'Pembelian Stok',
    FUND_IN: 'Modal Masuk',
  },
  en: {
    SALES: 'Sales',
    EXPENSE: 'Operating Expense',
    CAPEX: 'Assets/Capital',
    ADJUSTMENT: 'Adjustment',
    FUND_OUT: 'Funds Out',
    OTHER: 'Other',
    INVENTORY_PURCHASE: 'Inventory Purchase',
    FUND_IN: 'Funds In',
  },
};

export function categoryLabel(lang: ReportLang, category: string): string {
  return CATEGORY_LABELS[lang][category] ?? category;
}
