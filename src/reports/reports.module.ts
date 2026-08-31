// cotebek/src/reports/reports.module.ts
import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { AuthModule } from 'src/auth/auth.module';
import { TransactionsReportsService } from './transactions-reports.service';
import { OrdersReportsService } from './orders-reports.service';
import { NetProfitService } from './net-profit.service';
import { AppSettingsModule } from 'src/app-settings/app-settings.module';
import { ReportsExcelService } from './reports-excel.service';
import { ReportsPdfService } from './reports-pdf.service';
import { StaffActivityReportsService } from './staff-activity-reports.service';
import { CustomersModule } from 'src/customers/customers.module';

@Module({
  imports: [AuthModule, AppSettingsModule, CustomersModule],
  controllers: [ReportsController],
  providers: [
    OrdersReportsService,
    TransactionsReportsService,
    NetProfitService,
    StaffActivityReportsService,
    ReportsExcelService,
    ReportsPdfService,
  ],
})
export class ReportsModule {}
