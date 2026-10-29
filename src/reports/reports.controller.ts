// cotebek/src/reports/reports.controller.ts
import { Controller, Get, Query, UseGuards, Req, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from 'src/common/decorators/roles.decorator';
import { ApiBearerAuth, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { DualAuthGuard } from 'src/auth/dual-auth/dual-auth.guard';
import { SkipThrottle } from '@nestjs/throttler';
import { OrdersReportsService } from './orders-reports.service';
import { TransactionsReportsService } from './transactions-reports.service';
import { NetProfitService } from './net-profit.service';
// import { AppSettingsService } from 'src/app-settings/app-settings.service';
// import { ReportsExcelService } from './reports-excel.service';
import { ReportsPdfService } from './reports-pdf.service';
import { ReportQueryDto } from './dto/report-query.dto';
import { StaffActivityReportsService } from './staff-activity-reports.service';
import { ExportReportQueryDto } from './dto/export-report-query.dto';
import { CustomersService } from 'src/customers/customers.service';
import { ReportThemeService } from 'src/app-settings/report-theme.service';
import { OrderDurationReportsService } from './order-duration-reports.service';
import { ReportExportService } from './export/report-export.service';

@ApiTags('Reports')
@ApiSecurity('ApiKey')
@ApiBearerAuth('JWT')
@Controller('reports')
@SkipThrottle({ strict: true })
@UseGuards(DualAuthGuard, RolesGuard) // Selalu amankan API-mu!
export class ReportsController {
  constructor(
    private readonly ordersReportsService: OrdersReportsService,
    private readonly transactionsReportsService: TransactionsReportsService,
    private readonly netProfitService: NetProfitService,
    // private readonly reportsExcelService: ReportsExcelService,
    private readonly reportsPdfService: ReportsPdfService,
    // private readonly appSettingsService: AppSettingsService,
    private readonly staffActivityReportsService: StaffActivityReportsService,
    private readonly customersService: CustomersService,
    private readonly reportThemeService: ReportThemeService,
    private readonly orderDurationReportsService: OrderDurationReportsService,
    private readonly reportExportService: ReportExportService,
  ) {}

  @Get('summary')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getSummary(@Req() request: any, @Query() query: ReportQueryDto) {
    // Ambil appId dari satpam (API Key yang lagi dipakai)
    const appId = request.appInfo.id;

    return this.ordersReportsService.getSummary(
      appId,
      query.startDate,
      query.endDate,
    );
  }

  @Get('promo-budget')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getPromoBudget(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const appId = request.appInfo.id;
    return this.ordersReportsService.getPromoBudget(appId, startDate, endDate);
  }

  @Get('top-items')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  getTopItems(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const appId = request.appInfo.id;
    return this.ordersReportsService.getTopItems(appId, startDate, endDate);
  }

  // --- SALES TREND (Grafik Garis) ---
  @Get('sales-trend')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  getSalesTrend(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const appId = request.appInfo.id;
    return this.ordersReportsService.getSalesTrend(appId, startDate, endDate);
  }

  // --- PAYMENT METHODS (Grafik Lingkaran) ---
  @Get('payment-methods')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  getPaymentMethods(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const appId = request.appInfo.id;
    return this.ordersReportsService.getPaymentMethods(
      appId,
      startDate,
      endDate,
    );
  }

  @Get('overview')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  getOverview(@Req() request: any) {
    return this.ordersReportsService.getOverview(request.appInfo.id);
  }

  @Get('status-breakdown')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  getStatusBreakdown(@Req() request: any) {
    return this.ordersReportsService.getStatusBreakdown(request.appInfo.id);
  }

  @Get('staff-dashboard')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  getStaffDashboard(@Req() request: any) {
    return this.ordersReportsService.getStaffDashboard(request.appInfo.id);
  }

  @Get('expense-summary')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getExpenseSummary(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.transactionsReportsService.getExpenseSummary(
      request.appInfo.id,
      startDate,
      endDate,
    );
  }

  @Get('expense-by-category')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getExpenseByCategory(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.transactionsReportsService.getExpenseByCategory(
      request.appInfo.id,
      startDate,
      endDate,
    );
  }

  @Get('income-by-category')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getIncomeByCategory(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.transactionsReportsService.getIncomeByCategory(
      request.appInfo.id,
      startDate,
      endDate,
    );
  }

  @Get('payment-method-breakdown')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getPaymentMethodBreakdown(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.transactionsReportsService.getPaymentMethodBreakdown(
      request.appInfo.id,
      startDate,
      endDate,
    );
  }

  @Get('cash-flow-trend')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getCashFlowTrend(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.transactionsReportsService.getCashFlowTrend(
      request.appInfo.id,
      startDate,
      endDate,
    );
  }

  @Get('transaction-detail')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getTransactionDetail(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.transactionsReportsService.getTransactionDetail(
      request.appInfo.id,
      startDate,
      endDate,
    );
  }

  @Get('depreciation-detail')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getDepreciationDetail(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.netProfitService.getDepreciationBreakdown(
      request.appInfo.id,
      startDate,
      endDate,
    );
  }

  @Get('adjustments')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  getAdjustments(@Req() request: any, @Query() query: ReportQueryDto) {
    return this.transactionsReportsService.getAdjustments(
      request.appInfo.id,
      query.startDate,
      query.endDate,
    );
  }

  @Get('loan-balances')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  getLoanBalances(@Req() request: any) {
    return this.transactionsReportsService.getLoanBalances(request.appInfo.id);
  }

  @Get('net-profit')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getNetProfit(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.netProfitService.getNetProfit(
      request.appInfo.id,
      startDate,
      endDate,
    );
  }

  @Get('order-duration-anomalies')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getOrderDurationAnomalies(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.orderDurationReportsService.getDurationAnomalies(
      request.appInfo.id,
      startDate,
      endDate,
    );
  }

  @Get('staff-activity')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  async getStaffActivity(@Req() request: any, @Query() query: ReportQueryDto) {
    const appId = request.appInfo.id;
    const [orders, transactions] = await Promise.all([
      this.staffActivityReportsService.getStaffOrderActivity(
        appId,
        query.startDate,
        query.endDate,
      ),
      this.staffActivityReportsService.getStaffTransactionActivity(
        appId,
        query.startDate,
        query.endDate,
      ),
    ]);
    return {
      message: 'Staff activity report retrieved.',
      data: { orders: orders.data, transactions: transactions.data },
    };
  }

  @Get('top-customers')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getTopCustomers(@Req() request: any, @Query() query: ReportQueryDto) {
    return this.ordersReportsService.getTopCustomers(
      request.appInfo.id,
      query.startDate,
      query.endDate,
    );
  }

  @Get('customer-demographics')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getCustomerDemographics(@Req() request: any) {
    return this.customersService.getDemographics(request.appInfo.id);
  }

  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  @Get('tables')
  async getTables(@Req() req: any, @Query() query: ExportReportQueryDto) {
    const theme = await this.reportThemeService.resolve(req.appInfo.id);
    const data = await this.reportExportService.buildTables({
      appId: req.appInfo.id,
      businessName: theme.businessName,
      startDate: query.startDate,
      endDate: query.endDate,
      sections: query.sections,
      compareStartDate: query.compareStartDate,
      compareEndDate: query.compareEndDate,
    });
    return { message: 'Report tables retrieved.', data };
  }

  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  @Get('export/sections')
  async exportSections(@Req() req: any) {
    const data = await this.reportExportService.listSections(req.appInfo.id);
    return { message: 'Export sections retrieved.', data };
  }

  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  @Get('export')
  async exportReport(
    @Req() req: any,
    @Res() res: Response,
    @Query() query: ExportReportQueryDto,
  ) {
    const {
      startDate,
      endDate,
      compareStartDate,
      compareEndDate,
      sections,
      format = 'xlsx',
    } = query;
    const appId = req.appInfo.id;

    // const settings = await this.appSettingsService.findAll(appId);
    // const businessName = String(settings.data.business_name ?? 'CoTE System');
    // const safeName = businessName.replace(/\s+/g, '_');

    const theme = await this.reportThemeService.resolve(appId);
    const safeName =
      theme.businessName
        .replace(/[^A-Za-z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'CoTE';

    if (format === 'pdf') {
      const buffer = await this.reportsPdfService.generate({
        appId,
        // businessName,
        theme,
        startDate,
        endDate,
      });
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Laporan_${safeName}_${startDate}_${endDate}.pdf"`,
      });
      return res.send(buffer);
    }

    // V1
    /* const buffer = await this.reportsExcelService.generate(
      appId,
      // businessName,
      theme,
      startDate,
      endDate,
      compareStartDate,
      compareEndDate,
    ); */

    // V2
    const { buffer, contentType, extension } =
      await this.reportExportService.exportXlsx({
        appId,
        businessName: theme.businessName,
        startDate,
        endDate,
        sections,
        compareStartDate,
        compareEndDate,
      });

    res.set({
      // V1
      /* 'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="Laporan_${safeName}_${startDate}_${endDate}.xlsx"`, */

      // V2
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="Laporan_${safeName}_${startDate}_${endDate}.${extension}"`,
    });
    res.send(buffer);
  }
}
