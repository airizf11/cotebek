// cotebek/src/platform-stats/platform-stats.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { count, eq, and, ne, gte, lt, isNull } from 'drizzle-orm';

interface CachedStats {
  data: Record<string, unknown>;
  expiresAt: number;
}

@Injectable()
export class PlatformStatsService {
  private cache: CachedStats | null = null;
  private readonly CACHE_TTL_MS = 60_000;

  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  private growthPercent(current: number, previous: number): number | null {
    if (previous === 0) return null; // gak ada basis pembanding — bukan 0%, tapi "gak terhitung"
    return Math.round(((current - previous) / previous) * 1000) / 10;
  }

  async getStats() {
    if (this.cache && this.cache.expiresAt > Date.now()) {
      return { message: 'Platform stats retrieved.', data: this.cache.data };
    }

    const nowWIB = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const todayStr = nowWIB.toISOString().slice(0, 10);

    // Batas bulan — murni string/integer arithmetic, gak pake .setDate() lokal
    // (biar gak kena kelas bug yang sama kayak date-range.ts dulu)
    const [yearStr, monthStr] = todayStr.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const startOfThisMonthStr = `${yearStr}-${monthStr}-01`;
    let lastMonth = month - 1;
    let lastMonthYear = year;
    if (lastMonth === 0) {
      lastMonth = 12;
      lastMonthYear -= 1;
    }
    const startOfLastMonthStr = `${lastMonthYear}-${String(lastMonth).padStart(2, '0')}-01`;

    const startOfThisMonth = new Date(`${startOfThisMonthStr}T00:00:00+07:00`);
    const startOfLastMonth = new Date(`${startOfLastMonthStr}T00:00:00+07:00`);

    // Batas minggu — pake method UTC di epoch yang udah digeser WIB,
    // pola yang sama kayak fix date-range.ts
    const weekAnchor = new Date(nowWIB);
    const dayOfWeek = weekAnchor.getUTCDay();
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    weekAnchor.setUTCDate(weekAnchor.getUTCDate() - diffToMonday);
    const startOfThisWeek = new Date(
      `${weekAnchor.toISOString().slice(0, 10)}T00:00:00+07:00`,
    );

    const lastWeekAnchor = new Date(weekAnchor);
    lastWeekAnchor.setUTCDate(lastWeekAnchor.getUTCDate() - 7);
    const startOfLastWeek = new Date(
      `${lastWeekAnchor.toISOString().slice(0, 10)}T00:00:00+07:00`,
    );

    const startOfTodayWIB = new Date(`${todayStr}T00:00:00+07:00`);

    const [
      appsCount,
      usersCount,
      ordersTodayCount,
      allOrdersCount,
      allTxCount,
      newAppsThisMonthCount,
      newAppsLastMonthCount,
      ordersThisWeekCount,
      ordersLastWeekCount,
      activityTodayCount,
    ] = await Promise.all([
      this.db
        .select({ count: count() })
        .from(schema.apps)
        .where(eq(schema.apps.isActive, true)),
      this.db.select({ count: count() }).from(schema.users),
      this.db
        .select({ count: count() })
        .from(schema.orders)
        .where(
          and(
            ne(schema.orders.status, 'CANCELLED'),
            gte(schema.orders.createdAt, startOfTodayWIB),
          ),
        ),
      this.db
        .select({ count: count() })
        .from(schema.orders)
        .where(ne(schema.orders.status, 'CANCELLED')),
      this.db
        .select({ count: count() })
        .from(schema.transactions)
        .where(isNull(schema.transactions.deletedAt)),
      this.db
        .select({ count: count() })
        .from(schema.apps)
        .where(gte(schema.apps.createdAt, startOfThisMonth)),
      this.db
        .select({ count: count() })
        .from(schema.apps)
        .where(
          and(
            gte(schema.apps.createdAt, startOfLastMonth),
            lt(schema.apps.createdAt, startOfThisMonth),
          ),
        ),
      this.db
        .select({ count: count() })
        .from(schema.orders)
        .where(
          and(
            ne(schema.orders.status, 'CANCELLED'),
            gte(schema.orders.createdAt, startOfThisWeek),
          ),
        ),
      this.db
        .select({ count: count() })
        .from(schema.orders)
        .where(
          and(
            ne(schema.orders.status, 'CANCELLED'),
            gte(schema.orders.createdAt, startOfLastWeek),
            lt(schema.orders.createdAt, startOfThisWeek),
          ),
        ),
      this.db
        .select({ count: count() })
        .from(schema.auditLogs)
        .where(gte(schema.auditLogs.createdAt, startOfTodayWIB)),
    ]);

    const totalUsaha = appsCount[0]?.count ?? 0;
    const allTotalOrders = allOrdersCount[0]?.count ?? 0;
    const allTotalTx = allTxCount[0]?.count ?? 0;
    const newAppsThisMonth = newAppsThisMonthCount[0]?.count ?? 0;
    const newAppsLastMonth = newAppsLastMonthCount[0]?.count ?? 0;
    const ordersThisWeek = ordersThisWeekCount[0]?.count ?? 0;
    const ordersLastWeek = ordersLastWeekCount[0]?.count ?? 0;

    const data = {
      totalUsaha,
      totalUsers: usersCount[0]?.count ?? 0,
      ordersToday: ordersTodayCount[0]?.count ?? 0,
      activityToday: activityTodayCount[0]?.count ?? 0,
      allTotalOrders,
      allTotalTx,
      avgOrdPerApp:
        totalUsaha === 0
          ? 0
          : Math.round((allTotalOrders / totalUsaha) * 10) / 10,
      avgTxPerApp:
        totalUsaha === 0 ? 0 : Math.round((allTotalTx / totalUsaha) * 10) / 10,
      newAppsThisMonth,
      newAppsGrowthPercent: this.growthPercent(
        newAppsThisMonth,
        newAppsLastMonth,
      ),
      ordersThisWeek,
      ordersGrowthPercent: this.growthPercent(ordersThisWeek, ordersLastWeek),
      status: 'operational' as const,
      generatedAt: new Date().toISOString(),
    };

    this.cache = { data, expiresAt: Date.now() + this.CACHE_TTL_MS };
    return { message: 'Platform stats retrieved.', data };
  }
}
