// cotebek/src/reports/reports.module.ts
import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { AuthModule } from 'src/auth/auth.module';
import { TransactionsReportsService } from './transactions-reports.service';
import { OrdersReportsService } from './orders-reports.service';
import { NetProfitService } from './net-profit.service';
import { AppSettingsModule } from 'src/app-settings/app-settings.module';
// import { ReportsExcelService } from './reports-excel.service';
import { ReportsPdfService } from './reports-pdf.service';
import { StaffActivityReportsService } from './staff-activity-reports.service';
import { CustomersModule } from 'src/customers/customers.module';
import { OrderDurationReportsService } from './order-duration-reports.service';
import { SalesBuilder } from './export/sales.builder';
import { IncomeBuilder } from './export/income.builder';
import { ExpenseBuilder } from './export/expense.builder';
import { SummaryBuilder } from './export/summary.builder';
import { CashSummaryBuilder } from './export/cash-summary.builder';
import { ReportBuilderService } from './export/report-builder.service';
import { XlsxRenderer } from './export/renderers/xlsx.renderer';
import { ReportExportService } from './export/report-export.service';
import { DepreciationBuilder } from './export/depreciation.builder';
import { ProfitLossBuilder } from './export/profit-loss.builder';
import { PaymentMethodsBuilder } from './export/payment-methods.builder';
import { TopItemsBuilder } from './export/top-items.builder';
import { LedgerBuilder } from './export/ledger.builder';
import { ReceivablesBuilder } from './export/receivables.builder';
import { LoansBuilder } from './export/loans.builder';

@Module({
  imports: [AuthModule, AppSettingsModule, CustomersModule],
  controllers: [ReportsController],
  providers: [
    OrdersReportsService,
    TransactionsReportsService,
    NetProfitService,
    StaffActivityReportsService,
    OrderDurationReportsService,
    // ReportsExcelService,
    ReportsPdfService,
    SalesBuilder,
    IncomeBuilder,
    ExpenseBuilder,
    SummaryBuilder,
    CashSummaryBuilder,
    DepreciationBuilder,
    ProfitLossBuilder,
    PaymentMethodsBuilder,
    TopItemsBuilder,
    LedgerBuilder,
    ReceivablesBuilder,
    LoansBuilder,
    ReportBuilderService,
    XlsxRenderer,
    ReportExportService,
  ],
  exports: [
    OrdersReportsService,
    TransactionsReportsService,
    NetProfitService,
    StaffActivityReportsService,
    OrderDurationReportsService,
    ReportBuilderService,
  ],
})
export class ReportsModule {}
