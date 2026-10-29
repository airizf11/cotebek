// cotebek/src/reports/orders-reports.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import {
  eq,
  and,
  ne,
  gte,
  lte,
  sum,
  count,
  desc,
  sql,
  isNotNull,
  isNull,
  asc,
  inArray,
} from 'drizzle-orm';
import { AppSettingsService } from 'src/app-settings/app-settings.service';
import { SETTINGS_KEYS } from 'src/common/constants/settings.constant';
import { buildWibDateFilters } from 'src/common/utils/timezone.util';

@Injectable()
export class OrdersReportsService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private appSettingsService: AppSettingsService,
  ) {}

  async getSummary(appId: string, startDate?: string, endDate?: string) {
    const filters = [
      eq(schema.orders.appId, appId),
      ne(schema.orders.status, 'CANCELLED'),
      // eq(schema.orders.paymentStatus, 'PAID'),
      ...buildWibDateFilters(schema.orders.createdAt, startDate, endDate),
    ];

    const result = await this.db
      .select({
        totalRevenue: sum(schema.orders.finalAmount),
        totalCogs: sum(schema.orders.totalCogs),
        totalOrders: count(schema.orders.id),
      })
      .from(schema.orders)
      .where(and(...filters));

    const data = result[0];
    const revenue = Number(data.totalRevenue || 0);
    const cogs = Number(data.totalCogs || 0);

    return {
      message: 'Summary report successfully retrieved.',
      data: {
        revenue,
        cogs,
        grossProfit: revenue - cogs,
        totalOrders: Number(data.totalOrders || 0),
      },
    };
  }

  async getTopItems(appId: string, startDate?: string, endDate?: string) {
    const filters = [
      eq(schema.orders.appId, appId),
      ne(schema.orders.status, 'CANCELLED'),
      // eq(schema.orders.paymentStatus, 'PAID'),
      ...buildWibDateFilters(schema.orders.createdAt, startDate, endDate),
    ];

    const result = await this.db
      .select({
        itemName: schema.orderItems.itemName,
        totalSold: sum(schema.orderItems.qty),
        unit: sql<string | null>`MAX(${schema.items.unit})`,
      })
      .from(schema.orderItems)
      .innerJoin(schema.orders, eq(schema.orderItems.orderId, schema.orders.id))
      .leftJoin(schema.items, eq(schema.orderItems.itemId, schema.items.id))
      .where(and(...filters))
      .groupBy(schema.orderItems.itemName)
      .orderBy(desc(sum(schema.orderItems.qty)))
      .limit(10);

    return {
      message: 'Top 10 best-selling items successfully retrieved.',
      data: result.map((item) => ({
        itemName: item.itemName,
        totalSold: Number(item.totalSold || 0),
        unit: item.unit || null,
      })),
    };
  }

  async getSalesTrend(appId: string, startDate?: string, endDate?: string) {
    const filters = [
      eq(schema.orders.appId, appId),
      ne(schema.orders.status, 'CANCELLED'),
      // eq(schema.orders.paymentStatus, 'PAID'),
      ...buildWibDateFilters(schema.orders.createdAt, startDate, endDate),
    ];

    // const dateFormatted = sql<string>`TO_CHAR(${schema.orders.createdAt}, 'YYYY-MM-DD')`;
    const dateFormatted = sql<string>`TO_CHAR(${schema.orders.createdAt} AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')`;

    const result = await this.db
      .select({
        date: dateFormatted,
        revenue: sum(schema.orders.finalAmount),
        cogs: sum(schema.orders.totalCogs),
        orderCount: count(schema.orders.id),
      })
      .from(schema.orders)
      .where(and(...filters))
      .groupBy(dateFormatted)
      .orderBy(dateFormatted);

    return {
      message: 'Daily sales trend successfully retrieved.',
      data: result.map((item) => {
        const revenue = Number(item.revenue || 0);
        return {
          date: item.date,
          revenue,
          profit: revenue - Number(item.cogs || 0),
          orderCount: Number(item.orderCount || 0),
        };
      }),
    };
  }

  async getPromoBudget(appId: string, startDate?: string, endDate?: string) {
    const baseFilters = [
      eq(schema.orders.appId, appId),
      ne(schema.orders.status, 'CANCELLED'),
      // eq(schema.orders.paymentStatus, 'PAID'),
      ...buildWibDateFilters(schema.orders.createdAt, startDate, endDate),
    ];

    const [totals, promoOnly] = await Promise.all([
      this.db
        .select({
          totalDiscount: sum(schema.orders.discountAmount),
          grossAmount: sum(schema.orders.totalAmount),
        })
        .from(schema.orders)
        .where(and(...baseFilters)),

      this.db
        .select({ ordersWithPromo: count(schema.orders.id) })
        .from(schema.orders)
        .where(and(...baseFilters, isNotNull(schema.orders.promoId))),
    ]);

    const totalDiscount = Number(totals[0].totalDiscount || 0);
    const grossAmount = Number(totals[0].grossAmount || 0);

    return {
      message: 'Promo budget summary successfully retrieved.',
      data: {
        totalDiscount,
        ordersWithPromo: Number(promoOnly[0].ordersWithPromo || 0),
        discountPercentage:
          grossAmount === 0
            ? '0.0%'
            : ((totalDiscount / grossAmount) * 100).toFixed(1) + '%',
      },
    };
  }

  async getPaymentMethods(appId: string, startDate?: string, endDate?: string) {
    const filters = [
      eq(schema.transactions.appId, appId),
      eq(schema.transactions.type, 'IN'),
      eq(schema.transactions.paymentStatus, 'PAID'),
      // eq(schema.transactions.category, 'SALES'),
      isNull(schema.transactions.deletedAt), // del filtered

      // V1
      /* ne(schema.transactions.category, 'ADJUSTMENT'),
      ...buildWibDateFilters(schema.transactions.createdAt, startDate, endDate), */

      // V2
      // ne(schema.orders.status, 'CANCELLED'),
      // eq(schema.orders.paymentStatus, 'PAID'),
      // ...buildWibDateFilters(schema.orders.createdAt, startDate, endDate),

      ne(schema.transactions.category, 'ADJUSTMENT'),
      ...buildWibDateFilters(schema.transactions.createdAt, startDate, endDate),
    ];

    const result = await this.db
      .select({
        method: schema.transactions.paymentMethod,
        totalCount: count(schema.transactions.id),
      })
      .from(schema.transactions)
      // .innerJoin(schema.orders, eq(schema.transactions.referenceId, schema.orders.id))
      .where(and(...filters))
      .groupBy(schema.transactions.paymentMethod)
      .orderBy(desc(count(schema.transactions.id)));

    const totalTransactions = result.reduce(
      (sum, item) => sum + Number(item.totalCount),
      0,
    );

    return {
      message: 'Payment method statistics successfully retrieved.',
      data: result.map((item) => {
        const usageCount = Number(item.totalCount);
        return {
          method: item.method || 'UNKNOWN',
          count: usageCount,
          percentage:
            totalTransactions === 0
              ? '0.0%'
              : ((usageCount / totalTransactions) * 100).toFixed(1) + '%',
        };
      }),
    };
  }

  async getOverview(appId: string) {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);

    const [
      ordersToday,
      revenueToday,
      activeOrders,
      totalOrders,
      totalRevenue,
      totalCustomers,
      unpaidStats,
    ] = await Promise.all([
      this.db
        .select({ count: count() })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.appId, appId),
            ne(schema.orders.status, 'CANCELLED'),
            gte(schema.orders.createdAt, startOfToday),
            lte(schema.orders.createdAt, endOfToday),
          ),
        ),

      this.db
        .select({ total: sum(schema.orders.finalAmount) })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.appId, appId),
            ne(schema.orders.status, 'CANCELLED'),
            eq(schema.orders.paymentStatus, 'PAID'),
            gte(schema.orders.createdAt, startOfToday),
            lte(schema.orders.createdAt, endOfToday),
          ),
        ),

      this.db
        .select({ count: count() })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.appId, appId),
            ne(schema.orders.status, 'DONE'),
            ne(schema.orders.status, 'CANCELLED'),
          ),
        ),

      this.db
        .select({ count: count() })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.appId, appId),
            ne(schema.orders.status, 'CANCELLED'),
          ),
        ),

      this.db
        .select({ total: sum(schema.orders.finalAmount) })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.appId, appId),
            ne(schema.orders.status, 'CANCELLED'),
            eq(schema.orders.paymentStatus, 'PAID'),
          ),
        ),

      this.db
        .select({ count: count() })
        .from(schema.customers)
        .where(eq(schema.customers.appId, appId)),

      this.db
        .select({
          count: count(),
          totalAmount: sum(schema.orders.finalAmount),
        })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.appId, appId),
            eq(schema.orders.paymentStatus, 'UNPAID'),
            ne(schema.orders.status, 'CANCELLED'),
          ),
        ),
    ]);

    return {
      message: 'Overview report successfully retrieved.',
      data: {
        ordersToday: ordersToday[0]?.count ?? 0,
        revenueToday: Number(revenueToday[0]?.total ?? 0),
        activeOrders: activeOrders[0]?.count ?? 0,
        totalOrders: totalOrders[0]?.count ?? 0,
        totalRevenue: Number(totalRevenue[0]?.total ?? 0),
        totalCustomers: totalCustomers[0]?.count ?? 0,
        unpaidOrders: unpaidStats[0]?.count ?? 0,
        unpaidAmount: Number(unpaidStats[0]?.totalAmount ?? 0),
      },
    };
  }

  async getStatusBreakdown(appId: string) {
    const rows = await this.db
      .select({
        status: schema.orders.status,
        count: count(schema.orders.id),
      })
      .from(schema.orders)
      .where(eq(schema.orders.appId, appId))
      .groupBy(schema.orders.status);

    const breakdown: Record<string, number> = {
      RECEIVED: 0,
      IN_PROCESS: 0,
      READY: 0,
      DONE: 0,
      CANCELLED: 0,
    };

    rows.forEach((r) => {
      breakdown[r.status] = Number(r.count);
    });

    return {
      message: 'Order status breakdown retrieved.',
      data: breakdown,
    };
  }

  async getStaffDashboard(appId: string) {
    const windowDays = await this.appSettingsService.getValue<number>(
      appId,
      SETTINGS_KEYS.DASHBOARD_WINDOW_DAYS,
      7,
    );
    const safeWindowDays = Number(windowDays) || 7;

    const since = new Date();
    since.setDate(since.getDate() - safeWindowDays);
    since.setHours(0, 0, 0, 0);

    const [statusRows, paymentRows, ordersInWindow] = await Promise.all([
      this.db
        .select({
          status: schema.orders.status,
          count: count(schema.orders.id),
        })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.appId, appId),
            gte(schema.orders.createdAt, since),
          ),
        )
        .groupBy(schema.orders.status),

      this.db
        .select({
          paymentStatus: schema.orders.paymentStatus,
          count: count(schema.orders.id),
        })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.appId, appId),
            ne(schema.orders.status, 'CANCELLED'),
            gte(schema.orders.createdAt, since),
          ),
        )
        .groupBy(schema.orders.paymentStatus),

      this.db
        .select({ count: count() })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.appId, appId),
            // ne(schema.orders.status, 'CANCELLED'),
            gte(schema.orders.createdAt, since),
          ),
        ),
    ]);

    const statusBreakdown: Record<string, number> = {
      RECEIVED: 0,
      IN_PROCESS: 0,
      READY: 0,
      DONE: 0,
      CANCELLED: 0,
    };

    statusRows.forEach((r) => {
      statusBreakdown[r.status] = Number(r.count);
    });

    /* statusRows.forEach((r) => {
      breakdown[r.status] = Number(r.count);
    }); */

    const paymentBreakdown = { PAID: 0, UNPAID: 0 };
    paymentRows.forEach((r) => {
      paymentBreakdown[r.paymentStatus] = Number(r.count);
    });

    return {
      message: 'Staff dashboard retrieved.',
      data: {
        windowDays: safeWindowDays,
        totalOrders: ordersInWindow[0]?.count ?? 0,
        statusBreakdown,
        paymentBreakdown,
      },
    };
  }

  async getTopCustomers(appId: string, startDate?: string, endDate?: string) {
    const filters = [
      eq(schema.orders.appId, appId),
      ne(schema.orders.status, 'CANCELLED'),
      eq(schema.orders.paymentStatus, 'PAID'),
      isNotNull(schema.orders.customerId),
      ...buildWibDateFilters(schema.orders.createdAt, startDate, endDate),
    ];

    const result = await this.db
      .select({
        customerId: schema.orders.customerId,
        customerName: schema.customers.name,
        totalOrders: count(schema.orders.id),
        totalSpent: sum(schema.orders.finalAmount),
      })
      .from(schema.orders)
      .innerJoin(
        schema.customers,
        eq(schema.orders.customerId, schema.customers.id),
      )
      .where(and(...filters))
      .groupBy(schema.orders.customerId, schema.customers.name)
      .orderBy(desc(sum(schema.orders.finalAmount)))
      .limit(10);

    return {
      message: 'Top 10 customers successfully retrieved.',
      data: result.map((r) => ({
        customerId: r.customerId,
        customerName: r.customerName,
        totalOrders: Number(r.totalOrders),
        totalSpent: Number(r.totalSpent || 0),
      })),
    };
  }

  async getDailyReportOrders(appId: string, dateStr: string) {
    const [yesterdayOrders, inProcessOrders, unpaidOrders] = await Promise.all([
      this.db
        .select({
          orderNumber: schema.orders.orderNumber,
          customerName: schema.customers.name,
          finalAmount: schema.orders.finalAmount,
          paymentStatus: schema.orders.paymentStatus,
          status: schema.orders.status,
        })
        .from(schema.orders)
        .leftJoin(
          schema.customers,
          eq(schema.orders.customerId, schema.customers.id),
        )
        .where(
          and(
            eq(schema.orders.appId, appId),
            ne(schema.orders.status, 'CANCELLED'),
            ...buildWibDateFilters(schema.orders.createdAt, dateStr, dateStr),
          ),
        )
        .orderBy(asc(schema.orders.createdAt)),

      this.db
        .select({
          orderNumber: schema.orders.orderNumber,
          customerName: schema.customers.name,
          status: schema.orders.status,
          dueDate: schema.orders.dueDate,
        })
        .from(schema.orders)
        .leftJoin(
          schema.customers,
          eq(schema.orders.customerId, schema.customers.id),
        )
        .where(
          and(
            eq(schema.orders.appId, appId),
            inArray(schema.orders.status, ['RECEIVED', 'IN_PROCESS', 'READY']),
          ),
        )
        .orderBy(asc(schema.orders.dueDate)),

      this.db
        .select({
          orderNumber: schema.orders.orderNumber,
          customerName: schema.customers.name,
          finalAmount: schema.orders.finalAmount,
          createdAt: schema.orders.createdAt,
        })
        .from(schema.orders)
        .leftJoin(
          schema.customers,
          eq(schema.orders.customerId, schema.customers.id),
        )
        .where(
          and(
            eq(schema.orders.appId, appId),
            eq(schema.orders.paymentStatus, 'UNPAID'),
            ne(schema.orders.status, 'CANCELLED'),
          ),
        )
        .orderBy(asc(schema.orders.createdAt)),
    ]);

    return {
      message: 'Daily report order data successfully retrieved.',
      data: {
        yesterdayOrders: yesterdayOrders.map((o) => ({
          ...o,
          finalAmount: Number(o.finalAmount || 0),
          customerName: o.customerName ?? 'Tanpa nama',
        })),
        inProcessOrders: inProcessOrders.map((o) => ({
          ...o,
          customerName: o.customerName ?? 'Tanpa nama',
        })),
        unpaidOrders: unpaidOrders.map((o) => ({
          ...o,
          finalAmount: Number(o.finalAmount || 0),
          customerName: o.customerName ?? 'Tanpa nama',
        })),
      },
    };
  }
}
