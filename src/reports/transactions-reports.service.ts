// cotebek/src/reports/transactions-reports.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { eq, and, sum, count, desc, ne, sql, isNull } from 'drizzle-orm';
import { buildWibDateFilters } from 'src/common/utils/timezone.util';

@Injectable()
export class TransactionsReportsService {
  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async getTransactionDetail(
    appId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const filters = [
      eq(schema.transactions.appId, appId),
      isNull(schema.transactions.deletedAt),
      ...buildWibDateFilters(schema.transactions.createdAt, startDate, endDate),
    ];

    const rows = await this.db
      .select({
        txNumber: schema.transactions.txNumber,
        type: schema.transactions.type,
        category: schema.transactions.category,
        amount: schema.transactions.amount,
        description: schema.transactions.description,
        paymentMethod: schema.transactions.paymentMethod,
        createdAt: schema.transactions.createdAt,
      })
      .from(schema.transactions)
      .where(and(...filters))
      .orderBy(schema.transactions.createdAt);

    return {
      message: 'Transaction detail successfully retrieved.',
      data: rows.map((r) => ({ ...r, amount: Number(r.amount) })),
    };
  }

  async getExpenseSummary(appId: string, startDate?: string, endDate?: string) {
    const filters = [
      eq(schema.transactions.appId, appId),
      eq(schema.transactions.type, 'OUT'),
      eq(schema.transactions.paymentStatus, 'PAID'), // ← cuma expense yang udah dibayar
      ne(schema.transactions.category, 'ADJUSTMENT'),
      ne(schema.transactions.category, 'INVENTORY_PURCHASE'),
      ne(schema.transactions.category, 'CAPEX'),
      isNull(schema.transactions.deletedAt), // del filtered
      ...buildWibDateFilters(schema.transactions.createdAt, startDate, endDate),
    ];

    const result = await this.db
      .select({
        totalOut: sum(schema.transactions.amount),
        totalFee: sum(schema.transactions.fee),
        count: count(schema.transactions.id),
      })
      .from(schema.transactions)
      .where(and(...filters));

    return {
      message: 'Expense summary successfully retrieved.',
      data: {
        totalOut: Number(result[0].totalOut || 0),
        totalFee: Number(result[0].totalFee || 0),
        count: Number(result[0].count || 0),
      },
    };
  }

  async getExpenseByCategory(
    appId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const filters = [
      eq(schema.transactions.appId, appId),
      eq(schema.transactions.type, 'OUT'),
      eq(schema.transactions.paymentStatus, 'PAID'),
      ne(schema.transactions.category, 'ADJUSTMENT'),
      ne(schema.transactions.category, 'CAPEX'),
      ne(schema.transactions.category, 'INVENTORY_PURCHASE'),
      isNull(schema.transactions.deletedAt), // del filtered
      ...buildWibDateFilters(schema.transactions.createdAt, startDate, endDate),
    ];

    const result = await this.db
      .select({
        category: schema.transactions.category,
        total: sum(schema.transactions.amount),
        count: count(schema.transactions.id),
      })
      .from(schema.transactions)
      .where(and(...filters))
      .groupBy(schema.transactions.category)
      .orderBy(desc(sum(schema.transactions.amount)));

    return {
      message: 'Expense by category successfully retrieved.',
      data: result.map((r) => ({
        category: r.category,
        total: Number(r.total || 0),
        count: Number(r.count || 0),
      })),
    };
  }

  async getIncomeByCategory(
    appId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const filters = [
      eq(schema.transactions.appId, appId),
      eq(schema.transactions.type, 'IN'),
      eq(schema.transactions.paymentStatus, 'PAID'),
      ne(schema.transactions.category, 'ADJUSTMENT'),
      isNull(schema.transactions.deletedAt), // del filtered
      ...buildWibDateFilters(schema.transactions.createdAt, startDate, endDate),
    ];

    const result = await this.db
      .select({
        category: schema.transactions.category,
        total: sum(schema.transactions.amount),
        count: count(schema.transactions.id),
      })
      .from(schema.transactions)
      .where(and(...filters))
      .groupBy(schema.transactions.category)
      .orderBy(desc(sum(schema.transactions.amount)));

    return {
      message: 'Income by category successfully retrieved.',
      data: result.map((r) => ({
        category: r.category,
        total: Number(r.total || 0),
        count: Number(r.count || 0),
      })),
    };
  }

  async getCashFlowTrend(appId: string, startDate?: string, endDate?: string) {
    const filters = [
      eq(schema.transactions.appId, appId),
      eq(schema.transactions.paymentStatus, 'PAID'),
      ne(schema.transactions.category, 'ADJUSTMENT'),
      isNull(schema.transactions.deletedAt), // del filtered
      ...buildWibDateFilters(schema.transactions.createdAt, startDate, endDate),
    ];

    const dateFormatted = sql<string>`TO_CHAR(${schema.transactions.createdAt}, 'YYYY-MM-DD')`;

    const rows = await this.db
      .select({
        date: dateFormatted,
        type: schema.transactions.type,
        total: sum(schema.transactions.amount),
      })
      .from(schema.transactions)
      .where(and(...filters))
      .groupBy(dateFormatted, schema.transactions.type)
      .orderBy(dateFormatted);

    const byDate = new Map<string, { totalIn: number; totalOut: number }>();
    for (const row of rows) {
      const entry = byDate.get(row.date) ?? { totalIn: 0, totalOut: 0 };
      if (row.type === 'IN') entry.totalIn = Number(row.total || 0);
      else entry.totalOut = Number(row.total || 0);
      byDate.set(row.date, entry);
    }

    const data = Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({
        date,
        totalIn: v.totalIn,
        totalOut: v.totalOut,
        net: v.totalIn - v.totalOut,
      }));

    return { message: 'Cash flow trend successfully retrieved.', data };
  }

  async getPaymentMethodBreakdown(
    appId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const filters = [
      eq(schema.transactions.appId, appId),
      eq(schema.transactions.paymentStatus, 'PAID'),
      isNull(schema.transactions.deletedAt),
      ...buildWibDateFilters(schema.transactions.createdAt, startDate, endDate),
    ];

    const rows = await this.db
      .select({
        type: schema.transactions.type,
        method: schema.transactions.paymentMethod,
        totalCount: count(schema.transactions.id),
        totalAmount: sum(schema.transactions.amount),
      })
      .from(schema.transactions)
      .where(and(...filters))
      .groupBy(schema.transactions.type, schema.transactions.paymentMethod);

    const build = (type: 'IN' | 'OUT') => {
      const items = rows.filter((r) => r.type === type);
      const totalCount = items.reduce((s, i) => s + Number(i.totalCount), 0);
      return items.map((i) => ({
        method: i.method || 'UNKNOWN',
        count: Number(i.totalCount),
        totalAmount: Number(i.totalAmount || 0),
        percentage:
          totalCount === 0
            ? '0.0%'
            : ((Number(i.totalCount) / totalCount) * 100).toFixed(1) + '%',
      }));
    };

    return {
      message: 'Payment method breakdown successfully retrieved.',
      data: { in: build('IN'), out: build('OUT') },
    };
  }

  async getAdjustments(appId: string, startDate?: string, endDate?: string) {
    const filters = [
      eq(schema.transactions.appId, appId),
      eq(schema.transactions.category, 'ADJUSTMENT'),
      isNull(schema.transactions.deletedAt), // del filtered
      ...buildWibDateFilters(schema.transactions.createdAt, startDate, endDate),
    ];

    const rows = await this.db
      .select({
        id: schema.transactions.id,
        amount: schema.transactions.amount,
        description: schema.transactions.description,
        referenceId: schema.transactions.referenceId,
        createdAt: schema.transactions.createdAt,
      })
      .from(schema.transactions)
      .where(and(...filters))
      .orderBy(desc(schema.transactions.createdAt));

    const total = rows.reduce((sum, r) => sum + Number(r.amount), 0);

    return {
      message: 'Adjustment (refund/cancellation) transactions retrieved.',
      data: { total, count: rows.length, items: rows },
    };
  }

  async getDailyReportCashFlow(appId: string, dateStr: string) {
    const baseFilters = [
      eq(schema.transactions.appId, appId),
      eq(schema.transactions.paymentStatus, 'PAID'),
      ne(schema.transactions.category, 'ADJUSTMENT'),
      isNull(schema.transactions.deletedAt),
      ...buildWibDateFilters(schema.transactions.createdAt, dateStr, dateStr),
    ];

    const [totals, topExpenses] = await Promise.all([
      this.db
        .select({
          type: schema.transactions.type,
          total: sum(schema.transactions.amount),
        })
        .from(schema.transactions)
        .where(and(...baseFilters))
        .groupBy(schema.transactions.type),

      this.db
        .select({
          description: schema.transactions.description,
          amount: schema.transactions.amount,
        })
        .from(schema.transactions)
        .where(and(...baseFilters, eq(schema.transactions.type, 'OUT')))
        .orderBy(desc(schema.transactions.amount))
        .limit(3),
    ]);

    let totalIn = 0;
    let totalOut = 0;
    totals.forEach((row) => {
      if (row.type === 'IN') totalIn = Number(row.total || 0);
      else totalOut = Number(row.total || 0);
    });

    return {
      message: 'Daily report cash flow successfully retrieved.',
      data: {
        totalIn,
        totalOut,
        topExpenses: topExpenses.map((e) => ({
          description: e.description || 'Tanpa keterangan',
          amount: Number(e.amount),
        })),
      },
    };
  }
}
