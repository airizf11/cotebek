// cotebek/src/reports/net-profit.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { OrdersReportsService } from './orders-reports.service';
import { TransactionsReportsService } from './transactions-reports.service';
import { DRIZZLE } from 'src/database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { eq, isNull, and } from 'drizzle-orm';

@Injectable()
export class NetProfitService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private readonly ordersReportsService: OrdersReportsService,
    private readonly transactionsReportsService: TransactionsReportsService,
  ) {}

  async getDepreciationBreakdown(
    appId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const assetRows = await this.db
      .select({
        name: schema.assets.name,
        purchaseCost: schema.assets.purchaseCost,
        salvageValue: schema.assets.salvageValue,
        usefulLifeMonths: schema.assets.usefulLifeMonths,
        purchaseDate: schema.assets.purchaseDate,
      })
      .from(schema.assets)
      .where(
        and(eq(schema.assets.appId, appId), isNull(schema.assets.deletedAt)),
      );

    const periodStart = startDate
      ? new Date(`${startDate}T00:00:00+07:00`)
      : null;
    const periodEnd = endDate
      ? new Date(`${endDate}T23:59:59.999+07:00`)
      : new Date();

    // return assetRows.map((asset) => {
    const data = assetRows.map((asset) => {
      const cost = Number(asset.purchaseCost);
      const salvage = Number(asset.salvageValue);
      const lifeDays = asset.usefulLifeMonths * 30;
      const dailyRate = (cost - salvage) / lifeDays;

      const assetStart = asset.purchaseDate;
      const assetEnd = new Date(assetStart);
      assetEnd.setDate(assetEnd.getDate() + lifeDays);

      const overlapStart = periodStart
        ? new Date(Math.max(assetStart.getTime(), periodStart.getTime()))
        : assetStart;
      const overlapEnd = new Date(
        Math.min(assetEnd.getTime(), periodEnd.getTime()),
      );

      const overlapDays =
        overlapStart >= overlapEnd
          ? 0
          : Math.ceil(
              (overlapEnd.getTime() - overlapStart.getTime()) /
                (1000 * 60 * 60 * 24),
            );

      return {
        name: asset.name,
        purchaseCost: cost,
        purchaseDate: asset.purchaseDate,
        usefulLifeMonths: asset.usefulLifeMonths,
        depreciationThisPeriod: Math.round(dailyRate * overlapDays),
      };
    });
    return { message: 'Depreciation breakdown successfully retrieved.', data };
  }

  private async getDepreciationExpense(
    appId: string,
    startDate?: string,
    endDate?: string,
  ): Promise<number> {
    /* const assetRows = await this.db
      .select({
        purchaseCost: schema.assets.purchaseCost,
        salvageValue: schema.assets.salvageValue,
        usefulLifeMonths: schema.assets.usefulLifeMonths,
        purchaseDate: schema.assets.purchaseDate,
      })
      .from(schema.assets)
      .where(
        and(eq(schema.assets.appId, appId), isNull(schema.assets.deletedAt)),
      );

    if (assetRows.length === 0) return 0;

    const periodStart = startDate
      ? new Date(`${startDate}T00:00:00+07:00`)
      : null;
    const periodEnd = endDate
      ? new Date(`${endDate}T23:59:59.999+07:00`)
      : new Date();

    let total = 0;

    for (const asset of assetRows) {
      const cost = Number(asset.purchaseCost);
      const salvage = Number(asset.salvageValue);
      const lifeDays = asset.usefulLifeMonths * 30;
      const dailyRate = (cost - salvage) / lifeDays;

      const assetStart = asset.purchaseDate;
      const assetEnd = new Date(assetStart);
      assetEnd.setDate(assetEnd.getDate() + lifeDays);

      const overlapStart = periodStart
        ? new Date(Math.max(assetStart.getTime(), periodStart.getTime()))
        : assetStart;
      const overlapEnd = new Date(
        Math.min(assetEnd.getTime(), periodEnd.getTime()),
      );

      if (overlapStart >= overlapEnd) continue;

      const overlapDays = Math.ceil(
        (overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60 * 24),
      );

      total += dailyRate * overlapDays;
    }

    return Math.round(total); */

    const breakdown = await this.getDepreciationBreakdown(
      appId,
      startDate,
      endDate,
    );
    return breakdown.data.reduce((sum, a) => sum + a.depreciationThisPeriod, 0);
  }

  async getNetProfit(appId: string, startDate?: string, endDate?: string) {
    const [summary, expense, depreciationExpense] = await Promise.all([
      this.ordersReportsService.getSummary(appId, startDate, endDate),
      this.transactionsReportsService.getExpenseSummary(
        appId,
        startDate,
        endDate,
      ),
      this.getDepreciationExpense(appId, startDate, endDate),
    ]);

    const grossProfit = summary.data.grossProfit;
    const operatingExpense = expense.data.totalOut;

    return {
      message: 'Net profit successfully calculated.',
      data: {
        revenue: summary.data.revenue,
        cogs: summary.data.cogs,
        grossProfit,
        operatingExpense,
        depreciationExpense,
        netProfit: grossProfit - operatingExpense - depreciationExpense,
      },
    };
  }
}
