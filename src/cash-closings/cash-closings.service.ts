// cotebek/src/cash-closings/cash-closings.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE } from 'src/database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from 'src/database/schema';
import { eq, and, ne, isNull, gte, lte, sum, desc, sql } from 'drizzle-orm';
import { CreateCashClosingDto } from './dto/create-cash-closing.dto';

@Injectable()
export class CashClosingsService {
  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  private async getExpectedByMethod(
    appId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<Map<string, number>> {
    const rows = await this.db
      .select({
        method: schema.transactions.paymentMethod,
        type: schema.transactions.type,
        total: sum(schema.transactions.amount),
      })
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.appId, appId),
          // eq(schema.transactions.type, 'IN'),
          eq(schema.transactions.paymentStatus, 'PAID'),
          // ne(schema.transactions.category, 'ADJUSTMENT'),
          isNull(schema.transactions.deletedAt),

          // gte(schema.transactions.createdAt, periodStart),
          // lte(schema.transactions.createdAt, periodEnd),

          // gte(schema.transactions.paidAt, periodStart),
          // lte(schema.transactions.paidAt, periodEnd),

          sql`COALESCE(${schema.transactions.paidAt}, ${schema.transactions.createdAt}) >= ${periodStart}`,
          sql`COALESCE(${schema.transactions.paidAt}, ${schema.transactions.createdAt}) <= ${periodEnd}`,
        ),
      )
      // .groupBy(schema.transactions.paymentMethod);
      .groupBy(schema.transactions.paymentMethod, schema.transactions.type);

    const map = new Map<string, number>();

    // V1
    // rows.forEach((r) => map.set(r.method || 'UNKNOWN', Number(r.total || 0)));

    // V2
    for (const r of rows) {
      const method = r.method || 'UNKNOWN';
      const amount = Number(r.total || 0);
      const current = map.get(method) ?? 0;
      if (r.type === 'IN') {
        map.set(method, current + amount);
      } else if (r.type === 'OUT') {
        map.set(method, current - amount);
      }
    }

    return map;
  }

  async preview(appId: string, periodStart: string, periodEnd: string) {
    const expected = await this.getExpectedByMethod(
      appId,
      new Date(periodStart),
      new Date(periodEnd),
    );
    return {
      message: 'Expected cash amounts calculated.',
      data: Array.from(expected.entries()).map(([method, amount]) => ({
        method,
        expectedAmount: amount,
      })),
    };
  }

  async create(appId: string, dto: CreateCashClosingDto, userId?: string) {
    const periodStart = new Date(dto.periodStart);
    const periodEnd = new Date(dto.periodEnd);
    const expected = await this.getExpectedByMethod(
      appId,
      periodStart,
      periodEnd,
    );

    const methods = new Set([
      ...expected.keys(),
      ...dto.lines.map((l) => l.method),
    ]);

    const lines = Array.from(methods).map((method) => {
      const expectedAmount = expected.get(method) ?? 0;
      const actualAmount =
        dto.lines.find((l) => l.method === method)?.actualAmount ?? 0;
      return { method, expectedAmount, actualAmount };
    });

    const totalExpected = lines.reduce((s, l) => s + l.expectedAmount, 0);
    const totalActual = lines.reduce((s, l) => s + l.actualAmount, 0);

    const [row] = await this.db
      .insert(schema.cashClosings)
      .values({
        appId,
        periodStart,
        periodEnd,
        createdBy: userId,
        lines,
        totalExpected: String(totalExpected),
        totalActual: String(totalActual),
        totalDiff: String(totalActual - totalExpected),
        note: dto.note,
      })
      .returning();

    return { message: 'Cash closing recorded.', data: row };
  }

  async findAll(appId: string) {
    const rows = await this.db
      .select()
      .from(schema.cashClosings)
      .where(eq(schema.cashClosings.appId, appId))
      .orderBy(desc(schema.cashClosings.periodStart));

    return { message: 'Cash closings retrieved.', data: rows };
  }
}
