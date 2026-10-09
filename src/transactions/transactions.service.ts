// cotebek/src/transactions/transactions.service.ts
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import {
  eq,
  gte,
  lte,
  and,
  desc,
  count,
  sum,
  isNull,
  ilike,
} from 'drizzle-orm';
import { AuditService } from 'src/common/services/audit.service';
import { APP_ROLES, AUDIT_ACTIONS } from 'src/common/constants/enums.constant';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { paginate } from 'src/common/utils/paginate.util';
import { generateDocNumber } from 'src/common/utils/doc-number.util';

type DbOrTx =
  | NodePgDatabase<typeof schema>
  | Parameters<Parameters<NodePgDatabase<typeof schema>['transaction']>[0]>[0];

@Injectable()
export class TransactionsService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private auditService: AuditService,
  ) {}

  // Internal use only — no audit log here, caller (orders.service) logs its own action
  async recordInternal(
    tx: DbOrTx,
    params: {
      appId: string;
      type: 'IN' | 'OUT';
      category: string;
      amount: string; // string, biar konsisten sama decimal column
      paymentMethod?: string | null;
      description?: string;
      referenceId?: string;
      createdAt?: Date;
      handledBy?: string | null;
      teamMemberId?: string | null;
    },
  ) {
    // V1
    // const txNumber = await generateDocNumber(tx, params.appId, 'transaction');

    // V2
    const txNumber = await generateDocNumber(
      tx,
      params.appId,
      'transaction',
      params.createdAt?.toISOString(),
    );

    const [record] = await tx
      .insert(schema.transactions)
      .values({
        appId: params.appId,
        type: params.type,
        category: params.category as any,
        amount: params.amount,
        paymentMethod: params.paymentMethod,
        description: params.description,
        referenceId: params.referenceId,
        txNumber,
        handledBy: params.handledBy ?? null,
        teamMemberId: params.teamMemberId ?? null,
        paidAt: params.createdAt ?? new Date(),
        createdAt: params.createdAt,
      })
      .returning();
    return record;
  }

  async create(
    appId: string,
    dto: CreateTransactionDto,
    userId?: string | null,
    ipAddress?: string | null,
  ) {
    let teamMemberId: string | null = null;
    if (dto.teamMemberId) {
      const member = await this.db
        .select()
        .from(schema.teamMembers)
        .where(
          and(
            eq(schema.teamMembers.id, dto.teamMemberId),
            eq(schema.teamMembers.appId, appId),
          ),
        )
        .limit(1);

      if (!member[0]) {
        throw new BadRequestException('Team member not found.');
      }

      if (userId) {
        const callerRole = await this.db
          .select({ role: schema.userApps.role })
          .from(schema.userApps)
          .where(
            and(
              eq(schema.userApps.userId, userId),
              eq(schema.userApps.appId, appId),
            ),
          )
          .limit(1);

        const role = callerRole[0]?.role;
        const isSelf = member[0].userId === userId;
        const isUnlinked = member[0].userId === null;

        if (role === 'STAFF' && !isSelf && !isUnlinked) {
          throw new ForbiddenException(
            'Staff can only log entries under their own name or a team member without a linked account.',
          );
        }
      }

      teamMemberId = dto.teamMemberId;
    }

    // sumItem validet
    if (dto.items && dto.items.length > 0) {
      const itemsSubtotal = dto.items.reduce((sum, i) => sum + i.subtotal, 0);
      if (Math.abs(itemsSubtotal - dto.amount) > 0.01) {
        throw new BadRequestException(
          `Amount mismatch: items sum to ${itemsSubtotal} but amount is ${dto.amount}.`,
        );
      }
    }

    // Membungkus generate nomor dokumen dan insert ke dalam satu transaksi database
    const { record: newTx, txNumber } = await this.db.transaction(
      async (tx) => {
        // V1
        // const txNumber = await generateDocNumber(tx, appId, 'transaction');

        // V2
        const txNumber = await generateDocNumber(
          tx,
          appId,
          'transaction',
          dto.transactionDate,
        );

        const fee = dto.fee ?? 0;
        const netAmount =
          dto.type === 'IN' ? dto.amount - fee : dto.amount + fee;

        const inserted = await tx
          .insert(schema.transactions)
          .values({
            appId, // ID usahanya otomatis dari API Key! Gak bisa dipalsukan.
            type: dto.type,
            category: dto.category, // 'SALES', 'EXPENSE', dll
            amount: netAmount.toString(),
            fee: dto.fee ? dto.fee.toString() : undefined,
            paymentMethod: dto.paymentMethod,
            description: dto.description,
            txNumber,
            teamMemberId,
            handledBy: userId ?? null,
            metadata: dto.metadata, // Catatan JSON bebas
            createdAt: dto.transactionDate
              ? new Date(dto.transactionDate)
              : undefined,
            paymentStatus: dto.paymentStatus ?? 'PAID',
            paidAt:
              // (dto.paymentStatus ?? 'PAID') === 'PAID' ? new Date() : null,

              (dto.paymentStatus ?? 'PAID') === 'PAID'
                ? dto.transactionDate
                  ? new Date(dto.transactionDate)
                  : new Date()
                : null,
            dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          })
          .returning();

        if (dto.items && dto.items.length > 0) {
          await tx.insert(schema.txItems).values(
            dto.items.map((item) => ({
              transactionId: inserted[0].id,
              rawMaterialId: item.rawMaterialId ?? null,
              itemName: item.itemName,
              qty: item.qty.toString(),
              unit: item.unit,
              price: item.price.toString(),
              subtotal: item.subtotal.toString(),
            })),
          );
        }

        return { record: inserted[0], txNumber };
      },
    );

    // Audit log dijalankan di luar transaksi setelah data dipastikan aman tersimpan
    await this.auditService.log({
      appId,
      userId: userId ?? null,
      action: AUDIT_ACTIONS.CREATE_TRANSACTION,
      entity: 'transactions',
      entityId: newTx.id,
      after: {
        txNumber,
        type: dto.type,
        category: dto.category,
        amount: dto.amount,
      },
      ipAddress: ipAddress ?? null,
    });

    return {
      message: 'Transaction successfully recorded.',
      data: newTx,
      amount: dto.amount.toString(),
    };
  }

  async delete(
    appId: string,
    id: string,
    reason?: string,
    userId?: string | null,
    ipAddress?: string | null,
  ) {
    const record = await this.db
      .select()
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.id, id),
          eq(schema.transactions.appId, appId),
        ),
      )
      .limit(1);

    if (!record[0]) throw new NotFoundException('Transaction not found.');
    if (record[0].deletedAt) {
      throw new BadRequestException('Transaction already deleted.');
    }

    // closing lock
    if (record[0].paidAt) {
      const closing = await this.db
        .select({ id: schema.cashClosings.id })
        .from(schema.cashClosings)
        .where(
          and(
            eq(schema.cashClosings.appId, appId),
            lte(schema.cashClosings.periodStart, record[0].paidAt),
            gte(schema.cashClosings.periodEnd, record[0].paidAt),
          ),
        )
        .limit(1);

      if (closing[0]) {
        if (!reason || reason.trim().length === 0) {
          throw new BadRequestException(
            'This transaction is inside a locked cash closing period. A reason is required to delete it.',
          );
        }
        await this.db
          .update(schema.cashClosings)
          .set({ hasOverrideAfterLock: true })
          .where(eq(schema.cashClosings.id, closing[0].id));
      }
    }

    await this.db
      .update(schema.transactions)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(schema.transactions.id, id),
          eq(schema.transactions.appId, appId),
        ),
      );

    await this.auditService.log({
      appId,
      userId: userId ?? null,
      action: AUDIT_ACTIONS.DELETE_TRANSACTION,
      entity: 'transactions',
      entityId: id,
      before: { ...record[0], amount: Number(record[0].amount) },
      after: { deleted: true, reason: reason ?? null },
      ipAddress: ipAddress ?? null,
    });

    return { message: 'Transaction successfully deleted.' };
  }

  async findAll(
    appId: string,
    pagination: PaginationDto,
    startDate?: string,
    endDate?: string,
    type?: string,
    category?: string,
    search?: string,
    requestingUserId?: string | null,
    requestingUserRole?: string,
  ) {
    const { page = 1, limit = 20, offset } = pagination;

    const filters = [
      eq(schema.transactions.appId, appId),
      isNull(schema.transactions.deletedAt),
    ];

    // V1
    /* if (startDate)
      filters.push(gte(schema.transactions.createdAt, new Date(startDate)));
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filters.push(lte(schema.transactions.createdAt, end));
    } */

    // V2
    if (startDate) {
      filters.push(
        gte(
          schema.transactions.createdAt,
          new Date(`${startDate}T00:00:00+07:00`),
        ),
      );
    }
    if (endDate) {
      filters.push(
        lte(
          schema.transactions.createdAt,
          new Date(`${endDate}T23:59:59.999+07:00`),
        ),
      );
    }

    if (type === 'IN' || type === 'OUT') {
      filters.push(eq(schema.transactions.type, type as any));
    }

    if (category) {
      filters.push(eq(schema.transactions.category, category as any));
    }

    if (search) {
      filters.push(ilike(schema.transactions.description, `%${search}%`));
    }

    if (requestingUserRole === APP_ROLES.STAFF) {
      // V1
      /* const ownTeamMember = await this.db
        .select({ id: schema.teamMembers.id })
        .from(schema.teamMembers)
        .where(
          and(
            eq(schema.teamMembers.appId, appId),
            eq(schema.teamMembers.userId, requestingUserId ?? ''),
          ),
        )
        .limit(1);

      if (!ownTeamMember[0]) {
        return {
          message: 'Cash flow history successfully retrieved.',
          summary: { totalIn: 0, totalOut: 0, balance: 0 },
          ...paginate([], 0, page, limit),
        };
      }

      filters.push(eq(schema.transactions.teamMemberId, ownTeamMember[0].id)); */

      // V2
      filters.push(eq(schema.transactions.handledBy, requestingUserId ?? ''));
    }

    const [result, [{ total }], summaryRows] = await Promise.all([
      // Query 1: paginated rows
      this.db
        .select({
          id: schema.transactions.id,
          appId: schema.transactions.appId,
          txNumber: schema.transactions.txNumber,
          type: schema.transactions.type,
          category: schema.transactions.category,
          amount: schema.transactions.amount,
          fee: schema.transactions.fee,
          paymentMethod: schema.transactions.paymentMethod,
          paymentStatus: schema.transactions.paymentStatus,
          paidAt: schema.transactions.paidAt,
          dueDate: schema.transactions.dueDate,
          teamMemberId: schema.transactions.teamMemberId,
          teamMemberName: schema.teamMembers.name,
          description: schema.transactions.description,
          referenceId: schema.transactions.referenceId,
          metadata: schema.transactions.metadata,
          createdAt: schema.transactions.createdAt,
        })
        .from(schema.transactions)
        .leftJoin(
          schema.teamMembers,
          eq(schema.transactions.teamMemberId, schema.teamMembers.id),
        )
        .where(and(...filters))
        .orderBy(desc(schema.transactions.createdAt))
        .limit(limit)
        .offset(offset),

      // Query 2: total count for pagination
      this.db
        .select({ total: count() })
        .from(schema.transactions)
        .where(and(...filters)),

      // Query 3: SQL SUM GROUP BY — efisien tanpa full-table fetch
      this.db
        .select({
          type: schema.transactions.type,
          total: sum(schema.transactions.amount),
        })
        .from(schema.transactions)
        .where(and(...filters))
        .groupBy(schema.transactions.type),
    ]);

    const formatted = result.map((tx) => ({
      ...tx,
      amount: Number(tx.amount),
    }));

    // Build summary dari maksimal 2 baris (IN/OUT)
    let totalIn = 0;
    let totalOut = 0;
    summaryRows.forEach((row) => {
      if (row.type === 'IN') totalIn = Number(row.total ?? 0);
      if (row.type === 'OUT') totalOut = Number(row.total ?? 0);
    });

    return {
      message: 'Cash flow history successfully retrieved.',
      summary: { totalIn, totalOut, balance: totalIn - totalOut },
      ...paginate(formatted, Number(total), page, limit),
    };
  }

  async markAsPaid(
    appId: string,
    id: string,
    userId?: string | null,
    ipAddress?: string | null,
  ) {
    const record = await this.db
      .select()
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.id, id),
          eq(schema.transactions.appId, appId),
        ),
      )
      .limit(1);

    if (!record[0]) throw new NotFoundException('Transaction not found.');
    if (record[0].paymentStatus === 'PAID') {
      throw new BadRequestException('Transaction is already paid.');
    }

    await this.db
      .update(schema.transactions)
      .set({ paymentStatus: 'PAID', paidAt: new Date() })
      .where(
        and(
          eq(schema.transactions.id, id),
          eq(schema.transactions.appId, appId),
        ),
      );

    await this.auditService.log({
      appId,
      userId: userId ?? null,
      action: AUDIT_ACTIONS.MARK_TRANSACTION_PAID,
      entity: 'transactions',
      entityId: id,
      before: { paymentStatus: 'UNPAID' },
      after: { paymentStatus: 'PAID' },
      ipAddress: ipAddress ?? null,
    });

    return {
      message: 'Transaction marked as paid.',
      data: { id, paymentStatus: 'PAID' },
    };
  }

  async findOne(appId: string, id: string) {
    const record = await this.db
      .select({
        id: schema.transactions.id,
        appId: schema.transactions.appId,
        txNumber: schema.transactions.txNumber,
        type: schema.transactions.type,
        category: schema.transactions.category,
        amount: schema.transactions.amount,
        fee: schema.transactions.fee,
        paymentMethod: schema.transactions.paymentMethod,
        paymentStatus: schema.transactions.paymentStatus,
        paidAt: schema.transactions.paidAt,
        dueDate: schema.transactions.dueDate,
        teamMemberId: schema.transactions.teamMemberId,
        teamMemberName: schema.teamMembers.name,
        description: schema.transactions.description,
        referenceId: schema.transactions.referenceId,
        metadata: schema.transactions.metadata,
        createdAt: schema.transactions.createdAt,
      })
      .from(schema.transactions)
      .leftJoin(
        schema.teamMembers,
        eq(schema.transactions.teamMemberId, schema.teamMembers.id),
      )
      .where(
        and(
          eq(schema.transactions.id, id),
          eq(schema.transactions.appId, appId),
        ),
      )
      .limit(1);

    if (!record[0]) throw new NotFoundException('Transaction not found.');

    const items = await this.db
      .select()
      .from(schema.txItems)
      .where(eq(schema.txItems.transactionId, id));

    return {
      message: 'Transaction detail retrieved.',
      data: {
        ...record[0],
        amount: Number(record[0].amount),
        items: items.map((i) => ({
          ...i,
          qty: Number(i.qty),
          price: Number(i.price),
          subtotal: Number(i.subtotal),
        })),
      },
    };
  }
}
