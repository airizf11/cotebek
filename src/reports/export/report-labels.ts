// cotebek/src/reports/export/report-labels.ts
import type { ReportLang } from './report-table.types';

export const LABELS = {
  id: {
    no: 'No',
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
      'Semua uang yang keluar berdasarkan tanggal transaksi, termasuk pembelian stok, aset, modal keluar, dan pinjaman. Refund pembatalan order tidak termasuk.',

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
    sumCashDiffDesc:
      'Semua uang masuk dikurangi semua uang keluar (sama dengan total Buku Kas)',
    sumUnpaidDesc: 'Order periode ini yang belum dibayar saat laporan dibuat',
    sumOther: 'Pemasukan Lain & Refund',
    sumOtherDesc:
      'Uang masuk selain penjualan (modal masuk, pinjaman kembali, dll) dikurangi refund pembatalan',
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
    plCapexWarning:
      'Perhatian: ada pembelian aset pada periode ini tetapi Penyusutan bernilai 0. Kemungkinan asetnya belum didaftarkan di menu Aset, sehingga biayanya belum terhitung di laba.',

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

    // piutang
    receivablesTitle: 'Laporan Piutang',
    receivablesNote:
      'Order periode ini yang belum dibayar saat laporan dibuat, diurutkan dari yang paling lama. Perlebar periode untuk melihat order yang lebih lama.',
    phone: 'Telepon',
    ageDays: 'Umur_Hari',

    // sumary kas
    cashSummaryTitle: 'Ringkasan Arus Kas',
    cashSummaryNote:
      'Pemasukan dan pengeluaran sesungguhnya. Dana Masuk dan Dana Keluar (talangan, titipan, dll) dihitung terpisah, tidak masuk Pemasukan atau Pengeluaran.',
    csIncome: 'Pemasukan',
    csIncomeDesc: 'Uang masuk di luar Dana Masuk',
    csExpense: 'Pengeluaran',
    csExpenseDesc: 'Uang keluar di luar Dana Keluar',
    csNet: 'Selisih',
    csNetDesc: 'Pemasukan dikurangi Pengeluaran (positif berarti surplus)',
    csFundOut: 'Dana Keluar',
    csFundOutDesc:
      'Uang yang dibayarkan lebih dulu pada periode ini (talangan, titipan, dll)',
    csFundIn: 'Dana Masuk',
    csFundInDesc:
      'Uang yang kembali pada periode ini (pengembalian talangan, dll)',
    csFundBalance: 'Dana Belum Kembali',
    csFundBalanceDesc:
      'Seluruh Dana Keluar dikurangi Dana Masuk sampai akhir periode, dihitung dari awal pencatatan',
    csAvgExpense: 'Rata-rata Pengeluaran per Hari',
    csAvgExpenseDesc: 'Pengeluaran dibagi jumlah hari dalam periode',

    // pinjaman
    loansTitle: 'Laporan Pinjaman per Kontak',
    loansNote:
      'Pinjaman yang diberikan dan dikembalikan per kontak, dihitung dari awal pencatatan sampai akhir periode. Sisa = dipinjamkan dikurangi dikembalikan.',
    contact: 'Kontak',
    loanGiven: 'Dipinjamkan',
    loanReturned: 'Dikembalikan',
    loanOutstanding: 'Sisa',
    lastActivity: 'Aktivitas_Terakhir',
  },

  en: {
    no: 'No',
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

    // note
    salesNote:
      'Value of all orders by order date, including unpaid ones. Cancelled orders are excluded.',
    incomeNote:
      'Money received by payment date, including orders from earlier periods.',
    expenseNote:
      'All money paid out by transaction date, including stock and asset purchases, owner withdrawals, and loans. Order cancellation refunds are excluded.',

    // sumary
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
    sumCashDiffDesc:
      'All money in minus all money out (equals the Cash Ledger total)',
    sumUnpaidDesc: 'Orders of this period that are unpaid as of report time',
    sumOther: 'Other Income & Refunds',
    sumOtherDesc:
      'Money in other than sales (funds in, loan repayments, etc.) minus cancellation refunds',
    currentPeriod: 'This Period',
    previousPeriod: 'Previous Period',
    difference: 'Difference',
    change: 'Change',
    comparedWith: 'Compared with period',

    // aset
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
    plCapexWarning:
      'Warning: an asset was purchased in this period but Depreciation is 0. The asset may not be registered in the Assets menu, so its cost is not yet reflected in profit.',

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

    // receivable
    receivablesTitle: 'Receivables Report',
    receivablesNote:
      'Orders of this period that are unpaid as of report time, oldest first. Widen the period to see older orders.',
    phone: 'Phone',
    ageDays: 'Age_Days',

    // sumary cashflow
    cashSummaryTitle: 'Cash Flow Summary',
    cashSummaryNote:
      'Actual income and expenses. Funds In and Funds Out (advances, deposits, etc.) are counted separately and are not part of Income or Expenses.',
    csIncome: 'Income',
    csIncomeDesc: 'Money in, excluding Funds In',
    csExpense: 'Expenses',
    csExpenseDesc: 'Money out, excluding Funds Out',
    csNet: 'Net',
    csNetDesc: 'Income minus Expenses (positive means surplus)',
    csFundOut: 'Funds Out',
    csFundOutDesc:
      'Money paid out first in this period (advances, deposits, etc.)',
    csFundIn: 'Funds In',
    csFundInDesc: 'Money returned in this period (repaid advances, etc.)',
    csFundBalance: 'Funds Outstanding',
    csFundBalanceDesc:
      'All Funds Out minus Funds In up to the end of the period, since the first record',
    csAvgExpense: 'Average Daily Expense',
    csAvgExpenseDesc: 'Expenses divided by the number of days in the period',

    // loan
    loansTitle: 'Loans by Contact',
    loansNote:
      'Loans given and repaid per contact, counted from the first record up to the end of the period. Outstanding = lent minus repaid.',
    contact: 'Contact',
    loanGiven: 'Lent',
    loanReturned: 'Repaid',
    loanOutstanding: 'Outstanding',
    lastActivity: 'Last_Activity',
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
    LOAN_OUT: 'Pinjaman Keluar',
    LOAN_IN: 'Pinjaman Kembali',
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
    LOAN_OUT: 'Loan Given',
    LOAN_IN: 'Loan Repaid',
  },
};

export function categoryLabel(lang: ReportLang, category: string): string {
  return CATEGORY_LABELS[lang][category] ?? category;
}
