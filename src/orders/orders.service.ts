// cotebek/src/orders/orders.service.ts
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { AuditService } from 'src/common/services/audit.service';
import { AUDIT_ACTIONS } from 'src/common/constants/enums.constant';
import { QueryOrderDto } from './dto/query-order.dto';
import {
  eq,
  gte,
  lte,
  and,
  desc,
  count,
  sql,
  ne,
  or,
  ilike,
} from 'drizzle-orm';
import { paginate } from 'src/common/utils/paginate.util';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { PromosService } from 'src/promos/promos.service';
import { generateDocNumber } from 'src/common/utils/doc-number.util';
import { TransactionsService } from 'src/transactions/transactions.service';
import { TrackingWordsService } from 'src/common/services/tracking-words.service';
import { generateTrackingToken } from 'src/common/utils/tracking-token.util';
import { AppSettingsService } from 'src/app-settings/app-settings.service';
import { PushSubscriptionService } from 'src/notifications/push-subscription.service';
import { PushSenderService } from 'src/notifications/push-sender.service';
import { SubscribePushDto } from 'src/notifications/dto/subscribe-push.dto';
import { AgentWebhookService } from 'src/agent/agent-webhook.service';
import { ChannelDispatcherService } from 'src/notification-channels/channel-dispatcher.service';
import {
  orderReadyPush,
  orderStatusWhatsapp,
} from 'src/common/templates/message-templates';

// Status transition rules
// V1
/* const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  RECEIVED: ['IN_PROCESS', 'CANCELLED'],
  IN_PROCESS: ['READY', 'CANCELLED'],
  READY: ['DONE', 'CANCELLED'], // ← opsional, tergantung bisnis rule
  DONE: [], // terminal — tidak bisa diubah lagi
  CANCELLED: [], // terminal — tidak bisa diubah lagi
}; */

// V2
const ORDER_FLOW_PHASES = ['IN_PROCESS', 'READY'];

function buildAllowedTransitions(
  enabledPhases: string[],
): Record<string, string[]> {
  const flow = [
    'RECEIVED',
    ...ORDER_FLOW_PHASES.filter((p) => enabledPhases.includes(p)),
    'DONE',
  ];
  const transitions: Record<string, string[]> = { DONE: [], CANCELLED: [] };
  flow.forEach((status, i) => {
    if (status === 'DONE') return;
    transitions[status] = [flow[i + 1], 'CANCELLED'];
  });
  return transitions;
}

function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

/* function buildOrderWhatsappText(
  customerName: string | null,
  orderNumber: string,
  status: string,
  businessName: string,
): string {
  const hello = customerName ? `Halo ${customerName}` : 'Halo';
  const lines: Record<string, string> = {
    RECEIVED: `pesanan ${orderNumber} sudah kami terima. Terima kasih!`,
    IN_PROCESS: `pesanan ${orderNumber} sedang kami proses.`,
    READY: `pesanan ${orderNumber} sudah siap diambil. Silakan datang ya!`,
    DONE: `pesanan ${orderNumber} sudah selesai. Terima kasih sudah memakai jasa kami!`,
    CANCELLED: `pesanan ${orderNumber} dibatalkan. Hubungi kami jika ada pertanyaan.`,
  };
  return `${hello}, ${lines[status] ?? `status pesanan ${orderNumber}: ${status}.`}\n– ${businessName}`;
} */

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private auditService: AuditService,
    private promosService: PromosService,
    private transactionsService: TransactionsService,
    private trackingWordsService: TrackingWordsService,
    private appSettingsService: AppSettingsService,
    private pushSubscriptionService: PushSubscriptionService,
    private pushSenderService: PushSenderService,
    private agentWebhookService: AgentWebhookService,
    private channelDispatcher: ChannelDispatcherService,
  ) {}

  private async resolveTeamMemberId(
    appId: string,
    teamMemberId: string | undefined,
    handledBy: string | null | undefined,
  ): Promise<string | null> {
    if (!teamMemberId) return null;

    const member = await this.db
      .select()
      .from(schema.teamMembers)
      .where(
        and(
          eq(schema.teamMembers.id, teamMemberId),
          eq(schema.teamMembers.appId, appId),
        ),
      )
      .limit(1);

    if (!member[0]) throw new BadRequestException('Team member not found.');

    let callerRole: string | undefined;
    if (handledBy) {
      const roleRow = await this.db
        .select({ role: schema.userApps.role })
        .from(schema.userApps)
        .where(
          and(
            eq(schema.userApps.userId, handledBy),
            eq(schema.userApps.appId, appId),
          ),
        )
        .limit(1);
      callerRole = roleRow[0]?.role;
    }

    const isSelf = member[0].userId === handledBy;
    const isUnlinked = member[0].userId === null;

    if (callerRole === 'STAFF' && !isSelf && !isUnlinked) {
      throw new ForbiddenException(
        'Staff can only log entries under their own name or a team member without a linked account.',
      );
    }

    return teamMemberId;
  }

  async subscribeToPush(trackingToken: string, dto: SubscribePushDto) {
    const order = await this.db
      .select({ id: schema.orders.id })
      .from(schema.orders)
      .where(eq(schema.orders.trackingToken, trackingToken))
      .limit(1);

    if (!order[0]) throw new NotFoundException('Tracking token not found.');

    return this.pushSubscriptionService.subscribe(order[0].id, dto);
  }

  async create(
    appId: string,
    dto: CreateOrderDto,
    handledBy?: string | null,
    ipAddress?: string | null,
  ) {
    try {
      let callerRole: string | undefined;
      if (handledBy) {
        const roleRow = await this.db
          .select({ role: schema.userApps.role })
          .from(schema.userApps)
          .where(
            and(
              eq(schema.userApps.userId, handledBy),
              eq(schema.userApps.appId, appId),
            ),
          )
          .limit(1);
        callerRole = roleRow[0]?.role;
      }

      const isBackdating = !!(
        dto.orderDate ||
        dto.paidAt ||
        (dto.status && dto.status !== 'RECEIVED')
      );
      if (isBackdating && callerRole !== 'ADMIN' && callerRole !== 'OWNER') {
        throw new ForbiddenException(
          'Only Admin/Owner can backdate orders or set an initial status.',
        );
      }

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

        // Lapis 1: STAFF cuma boleh pilih dirinya sendiri, atau anggota
        // yang gak punya akun (gak ada userId nempel). OWNER/ADMIN bebas.
        /* if (handledBy) {
          const callerRole = await this.db
            .select({ role: schema.userApps.role })
            .from(schema.userApps)
            .where(
              and(
                eq(schema.userApps.userId, handledBy),
                eq(schema.userApps.appId, appId),
              ),
            )
            .limit(1);

          const role = callerRole[0]?.role;
          const isSelf = member[0].userId === handledBy;
          const isUnlinked = member[0].userId === null;

          if (role === 'STAFF' && !isSelf && !isUnlinked) {
            throw new ForbiddenException(
              'Staff can only log entries under their own name or a team member without a linked account.',
            );
          }
        } */

        const isSelf = member[0].userId === handledBy;
        const isUnlinked = member[0].userId === null;

        if (callerRole === 'STAFF' && !isSelf && !isUnlinked) {
          throw new ForbiddenException(
            'Staff can only log entries under their own name or a team member without a linked account.',
          );
        }

        teamMemberId = dto.teamMemberId;
      }

      // upd validet
      // cust
      if (dto.customerId) {
        const customer = await this.db
          .select({ id: schema.customers.id })
          .from(schema.customers)
          .where(
            and(
              eq(schema.customers.id, dto.customerId),
              eq(schema.customers.appId, appId),
            ),
          )
          .limit(1);

        if (!customer[0]) {
          throw new BadRequestException('Customer not found.');
        }
      }

      // sumItem
      const itemsSubtotal = dto.items.reduce((sum, i) => sum + i.subtotal, 0);
      if (Math.abs(itemsSubtotal - dto.totalAmount) > 0.01) {
        throw new BadRequestException(
          `Total amount mismatch: items sum to ${itemsSubtotal} but totalAmount is ${dto.totalAmount}.`,
        );
      }

      // cogs
      const itemsCogs = dto.items.reduce((sum, i) => sum + i.cogs * i.qty, 0);
      if (Math.abs(itemsCogs - dto.totalCogs) > 0.01) {
        throw new BadRequestException(
          `Total COGS mismatch: items sum to ${itemsCogs} but totalCogs is ${dto.totalCogs}.`,
        );
      }

      const { order: result, orderNumber } = await this.db.transaction(
        async (tx) => {
          // doc number — sudah fix #1, tetap di sini
          const orderNumber = await generateDocNumber(
            tx,
            appId,
            'order',
            dto.orderDate,
          );
          const trackingToken = await generateTrackingToken(
            tx,
            this.trackingWordsService,
          );

          const paymentStatus = dto.paymentStatus ?? 'UNPAID';

          // Fix #2: promo validation dipindah ke DALAM transaction, pass tx
          let promoId: string | null = null;
          let discountAmount = 0;

          if (dto.promoCode) {
            const itemIds = dto.items
              .map((i) => i.itemId)
              .filter(Boolean) as string[];
            const { promo, discountAmount: discount } =
              await this.promosService.validateAndGetPromo(
                appId,
                dto.promoCode,
                dto.totalAmount,
                dto.customerId ?? null,
                itemIds,
                tx, // ← pass tx biar lock-nya satu transaksi
              );
            promoId = promo.id;
            discountAmount = discount;
          }

          const finalAmount = dto.totalAmount - discountAmount;

          const newOrder = await tx
            .insert(schema.orders)
            .values({
              appId,
              customerId: dto.customerId ?? null,
              handledBy: handledBy ?? null,
              teamMemberId,
              orderNumber,
              trackingToken,
              totalAmount: dto.totalAmount.toString(),
              totalCogs: dto.totalCogs.toString(),
              // status: 'RECEIVED',
              status: dto.status ?? 'RECEIVED',
              dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
              metadata: dto.metadata,
              promoId,
              discountAmount: discountAmount.toString(),
              finalAmount: finalAmount.toString(),
              paymentMethod: dto.paymentMethod,
              paymentStatus,
              paidAt:
                paymentStatus === 'PAID'
                  ? dto.paidAt
                    ? new Date(dto.paidAt)
                    : dto.orderDate
                      ? new Date(dto.orderDate)
                      : new Date()
                  : null,
              createdAt: dto.orderDate ? new Date(dto.orderDate) : undefined,
            })
            .returning();

          const orderId = newOrder[0].id;

          const itemsToInsert = dto.items.map((item) => ({
            orderId,
            itemId: item.itemId ?? null,
            itemName: item.itemName,
            qty: item.qty.toString(),
            price: item.price.toString(),
            cogs: item.cogs.toString(),
            subtotal: item.subtotal.toString(),
            metadata: item.metadata,
          }));

          await tx.insert(schema.orderItems).values(itemsToInsert);

          const txCreatedAt = dto.paidAt
            ? new Date(dto.paidAt)
            : dto.orderDate
              ? new Date(dto.orderDate)
              : undefined;

          if (paymentStatus === 'PAID') {
            await this.transactionsService.recordInternal(tx, {
              appId,
              type: 'IN',
              category: 'SALES',
              amount: finalAmount.toString(),
              paymentMethod: dto.paymentMethod,
              description: `Sales for ${orderNumber}`,
              referenceId: orderId,
              createdAt: txCreatedAt,
              handledBy: handledBy ?? null,
              teamMemberId,
            });
          }

          if (promoId) {
            await tx.insert(schema.promoUsages).values({
              appId,
              promoId,
              orderId,
              customerId: dto.customerId ?? null,
              discountAmount: discountAmount.toString(),
            });

            await tx
              .update(schema.promos)
              .set({ usageCount: sql`${schema.promos.usageCount} + 1` })
              .where(eq(schema.promos.id, promoId));
          }

          return { order: newOrder[0], orderNumber };
        },
      );

      await this.auditService.log({
        appId,
        userId: handledBy ?? null,
        action: AUDIT_ACTIONS.CREATE_ORDER,
        entity: 'orders',
        entityId: result.id,
        after: { orderNumber, totalAmount: dto.totalAmount },
        ipAddress: ipAddress ?? null,
      });

      this.agentWebhookService.push(appId, {
        eventType: AUDIT_ACTIONS.CREATE_ORDER,
        entity: 'orders',
        entityId: result.id,
        after: { orderNumber, totalAmount: dto.totalAmount },
      });

      return { message: 'Order successfully recorded.', data: result };
    } catch (error) {
      if (error instanceof HttpException) throw error;

      this.logger.error(
        'Order transaction failed, rollback executed',
        error instanceof Error ? error.stack : String(error),
        OrdersService.name,
      );
      throw new InternalServerErrorException('Failed to process order.');
    }
  }

  async findAll(appId: string, query: QueryOrderDto) {
    const {
      page = 1,
      limit = 20,
      offset,
      search,
      status,
      paymentStatus,
      startDate,
      endDate,
      customerId,
    } = query;

    const filters = [eq(schema.orders.appId, appId)];

    if (search) {
      filters.push(
        or(
          ilike(schema.orders.orderNumber, `%${search}%`),
          ilike(schema.customers.name, `%${search}%`),
          ilike(schema.customers.phone, `%${search}%`),
        ) as any,
      );
    }

    if (status) filters.push(eq(schema.orders.status, status as any));
    if (paymentStatus)
      filters.push(eq(schema.orders.paymentStatus, paymentStatus));

    if (customerId) filters.push(eq(schema.orders.customerId, customerId));

    if (startDate)
      filters.push(gte(schema.orders.createdAt, new Date(startDate)));
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filters.push(lte(schema.orders.createdAt, end));
    }

    const [orders, [{ total }]] = await Promise.all([
      this.db
        .select({
          id: schema.orders.id,
          orderNumber: schema.orders.orderNumber,
          totalAmount: schema.orders.totalAmount,
          discountAmount: schema.orders.discountAmount,
          finalAmount: schema.orders.finalAmount,
          status: schema.orders.status,
          dueDate: schema.orders.dueDate,
          paymentMethod: schema.orders.paymentMethod,
          paymentStatus: schema.orders.paymentStatus,
          handledBy: schema.orders.handledBy,
          customerId: schema.orders.customerId,
          // ✅ join customer name langsung
          customerName: schema.customers.name,
          customerPhone: schema.customers.phone,
          createdAt: schema.orders.createdAt,
        })
        .from(schema.orders)
        .leftJoin(
          schema.customers,
          eq(schema.orders.customerId, schema.customers.id),
        )
        .where(and(...filters))
        .orderBy(desc(schema.orders.createdAt))
        .limit(limit)
        .offset(offset),

      this.db
        .select({ total: count() })
        .from(schema.orders)
        .leftJoin(
          schema.customers,
          eq(schema.orders.customerId, schema.customers.id),
        )
        .where(and(...filters)),
    ]);

    const formatted = orders.map((o) => ({
      ...o,
      totalAmount: Number(o.totalAmount),
      discountAmount: Number(o.discountAmount),
      finalAmount: Number(o.finalAmount),
    }));

    return {
      message: 'Order list successfully retrieved.',
      ...paginate(formatted, Number(total), page, limit),
    };
  }

  async findOne(appId: string, id: string) {
    const order = await this.db
      .select({
        id: schema.orders.id,
        orderNumber: schema.orders.orderNumber,
        trackingToken: schema.orders.trackingToken,
        status: schema.orders.status,
        totalAmount: schema.orders.totalAmount,
        totalCogs: schema.orders.totalCogs,
        discountAmount: schema.orders.discountAmount,
        finalAmount: schema.orders.finalAmount,
        paymentMethod: schema.orders.paymentMethod,
        paymentStatus: schema.orders.paymentStatus,
        paidAt: schema.orders.paidAt,
        dueDate: schema.orders.dueDate,
        metadata: schema.orders.metadata,
        createdAt: schema.orders.createdAt,
        customerId: schema.orders.customerId,
        customerName: schema.customers.name,
        customerPhone: schema.customers.phone,
        handledBy: schema.orders.handledBy,
        handledByName: schema.users.name,
        teamMemberId: schema.orders.teamMemberId,
        teamMemberName: schema.teamMembers.name,
        promoId: schema.orders.promoId,
        promoName: schema.promos.name,
        promoCode: schema.promos.code,
      })
      .from(schema.orders)
      .leftJoin(
        schema.customers,
        eq(schema.orders.customerId, schema.customers.id),
      )
      .leftJoin(schema.users, eq(schema.orders.handledBy, schema.users.id))
      .leftJoin(
        schema.teamMembers,
        eq(schema.orders.teamMemberId, schema.teamMembers.id),
      )
      .leftJoin(schema.promos, eq(schema.orders.promoId, schema.promos.id))
      .where(and(eq(schema.orders.id, id), eq(schema.orders.appId, appId)))
      .limit(1);

    if (!order[0]) throw new NotFoundException('Order not found.');

    // Get order items
    const items = await this.db
      .select()
      .from(schema.orderItems)
      .where(eq(schema.orderItems.orderId, id));

    return {
      message: 'Order detail successfully retrieved.',
      data: {
        ...order[0],
        totalAmount: Number(order[0].totalAmount),
        totalCogs: Number(order[0].totalCogs),
        discountAmount: Number(order[0].discountAmount),
        finalAmount: Number(order[0].finalAmount),
        items: items.map((i) => ({
          ...i,
          qty: Number(i.qty),
          price: Number(i.price),
          cogs: Number(i.cogs),
          subtotal: Number(i.subtotal),
        })),
      },
    };
  }

  async markAsPaid(
    appId: string,
    id: string,
    paymentMethod?: string,
    teamMemberId?: string,
    userId?: string | null,
    ipAddress?: string | null,
    paidAt?: string,
  ) {
    const order = await this.db
      .select()
      .from(schema.orders)
      .where(and(eq(schema.orders.id, id), eq(schema.orders.appId, appId)))
      .limit(1);

    if (!order[0]) throw new NotFoundException('Order not found.');

    const finalAmount = order[0].finalAmount;
    if (finalAmount === null) {
      throw new BadRequestException('Order has no valid final amount.');
    }

    const finalMethod = paymentMethod ?? order[0].paymentMethod;
    const effectivePaidAt = paidAt ? new Date(paidAt) : new Date();

    const resolvedTeamMemberId = await this.resolveTeamMemberId(
      appId,
      teamMemberId,
      userId,
    );

    const updated = await this.db.transaction(async (tx) => {
      const result = await tx
        .update(schema.orders)
        .set({
          paymentStatus: 'PAID',
          // paidAt: new Date(),
          paidAt: effectivePaidAt,
          paymentMethod: finalMethod,
        })
        .where(
          and(
            eq(schema.orders.id, id),
            eq(schema.orders.appId, appId),
            eq(schema.orders.paymentStatus, 'UNPAID'),
            ne(schema.orders.status, 'CANCELLED'),
          ),
        )
        .returning({ id: schema.orders.id });

      if (result.length === 0) return null;

      await this.transactionsService.recordInternal(tx, {
        appId,
        type: 'IN',
        category: 'SALES',
        amount: finalAmount,
        paymentMethod: finalMethod,
        description: `Sales for ${order[0].orderNumber}`,
        referenceId: id,
        createdAt: effectivePaidAt,
        handledBy: userId ?? null,
        teamMemberId: resolvedTeamMemberId,
      });

      return result[0];
    });

    if (!updated) {
      throw new BadRequestException(
        'Order could not be marked as paid — it may already be paid or has been cancelled.',
      );
    }

    /* const resolvedTeamMemberId = await this.resolveTeamMemberId(
      appId,
      teamMemberId,
      userId,
    ); */

    await this.auditService.log({
      appId,
      userId: userId ?? null,
      teamMemberId: resolvedTeamMemberId,
      action: AUDIT_ACTIONS.MARK_ORDER_PAID,
      entity: 'orders',
      entityId: id,
      before: { paymentStatus: 'UNPAID' },
      after: { paymentStatus: 'PAID', paymentMethod: finalMethod },
      ipAddress: ipAddress ?? null,
    });

    this.agentWebhookService.push(appId, {
      eventType: AUDIT_ACTIONS.MARK_ORDER_PAID,
      entity: 'orders',
      entityId: id,
      before: { paymentStatus: 'UNPAID' },
      after: { paymentStatus: 'PAID', paymentMethod: finalMethod },
    });

    return {
      message: 'Order marked as paid.',
      data: { id, paymentStatus: 'PAID' },
    };
  }

  async updateStatus(
    appId: string,
    id: string,
    dto: UpdateOrderStatusDto,
    userId?: string | null,
    ipAddress?: string | null,
  ) {
    const order = await this.db
      .select()
      .from(schema.orders)
      .where(and(eq(schema.orders.id, id), eq(schema.orders.appId, appId)))
      .limit(1);

    if (!order[0]) throw new NotFoundException('Order not found.');

    const currentStatus = order[0].status;
    // V1 const allowed = ALLOWED_TRANSITIONS[currentStatus] ?? [];
    // V2
    const enabledPhases = await this.appSettingsService.getValue<string[]>(
      appId,
      'order_flow',
      ORDER_FLOW_PHASES,
    );
    const allowed = buildAllowedTransitions(enabledPhases)[currentStatus] ?? [];

    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Cannot transition from ${currentStatus} to ${dto.status}. Allowed: ${allowed.join(', ') || 'none (terminal status)'}`,
      );
    }

    const finalAmount = order[0].finalAmount;

    const updated = await this.db.transaction(async (tx) => {
      const result = await tx
        .update(schema.orders)
        .set({ status: dto.status })
        .where(
          and(
            eq(schema.orders.id, id),
            eq(schema.orders.appId, appId),
            eq(schema.orders.status, currentStatus), // guard: gagal kalau status udah berubah sejak dibaca
          ),
        )
        .returning({
          id: schema.orders.id,
          paymentStatus: schema.orders.paymentStatus, // ambil paymentStatus TERKINI (bukan yang dibaca duluan)
        });

      if (result.length === 0) return null;

      if (
        dto.status === 'CANCELLED' &&
        result[0].paymentStatus === 'PAID' && // pakai nilai fresh, bukan order[0] yang udah stale
        finalAmount !== null &&
        Number(finalAmount) > 0
      ) {
        /* // Soft-delete transaksi SALES asli — biar gak numpuk lagi di
        // payment-method/income stats seolah masih order aktif
        await tx
          .update(schema.transactions)
          .set({ deletedAt: new Date() })
          .where(
            and(
              eq(schema.transactions.referenceId, id),
              eq(schema.transactions.category, 'SALES'),
              eq(schema.transactions.type, 'IN'),
            ),
          ); */

        await this.transactionsService.recordInternal(tx, {
          appId,
          type: 'OUT',
          category: 'ADJUSTMENT',
          amount: finalAmount,
          paymentMethod: order[0].paymentMethod,
          description: `Cancellation of order ${order[0].orderNumber}`,
          referenceId: id,
        });
      }

      return result[0];
    });

    if (!updated) {
      throw new BadRequestException(
        'Order status changed by another request — please refresh and try again.',
      );
    }

    const resolvedTeamMemberId = await this.resolveTeamMemberId(
      appId,
      dto.teamMemberId,
      userId,
    );

    await this.auditService.log({
      appId,
      userId: userId ?? null,
      teamMemberId: resolvedTeamMemberId,
      action: AUDIT_ACTIONS.UPDATE_ORDER_STATUS,
      entity: 'orders',
      entityId: id,
      before: { status: currentStatus },
      after: { status: dto.status },
      ipAddress: ipAddress ?? null,
    });

    // send push
    if (dto.status === 'READY') {
      // Fire-and-forget — jangan await, jangan sampe gagal kirim push
      // bikin response ke kasir jadi lambat atau ke-throw error.
      this.pushSenderService
        .notifyOrder(id, {
          // V1
          /* title: 'Pesanan Siap Diambil! 🎉',
          body: `Order ${order[0].orderNumber} sudah siap, silakan diambil.`, */

          // V2
          ...orderReadyPush({ orderNumber: order[0].orderNumber }),

          url: `/track/${order[0].trackingToken}`,
        })
        .catch((err) =>
          this.logger.error('Failed to dispatch push notification', err),
        );
    }

    // auto send wa updet
    const autoSendWa = await this.appSettingsService.getValue<boolean>(
      appId,
      'wa_auto_send_order_status',
      false,
    );
    if (autoSendWa && (dto.status === 'READY' || dto.status === 'DONE')) {
      this.sendOrderWhatsapp(appId, id).catch((err) =>
        this.logger.error('Failed to send WhatsApp order update', err),
      );
    }

    this.agentWebhookService.push(appId, {
      eventType: AUDIT_ACTIONS.UPDATE_ORDER_STATUS,
      entity: 'orders',
      entityId: id,
      before: { status: currentStatus },
      after: { status: dto.status },
    });

    return {
      message: `Order status updated to ${dto.status}.`,
      data: { id, status: dto.status },
    };
  }

  async sendOrderWhatsapp(
    appId: string,
    id: string,
    actor?: { userId?: string | null; ipAddress?: string | null },
  ): Promise<{ sent: boolean; reason?: string }> {
    const rows = await this.db
      .select({
        orderNumber: schema.orders.orderNumber,
        status: schema.orders.status,
        customerName: schema.customers.name,
        customerPhone: schema.customers.phone,
      })
      .from(schema.orders)
      .leftJoin(
        schema.customers,
        eq(schema.orders.customerId, schema.customers.id),
      )
      .where(and(eq(schema.orders.id, id), eq(schema.orders.appId, appId)))
      .limit(1);

    const order = rows[0];
    if (!order) throw new NotFoundException('Order not found.');
    if (!order.customerPhone)
      return { sent: false, reason: 'NO_CUSTOMER_PHONE' };

    const phone = normalizePhone(order.customerPhone);
    if (!phone) return { sent: false, reason: 'INVALID_PHONE' };

    const instanceName = await this.appSettingsService.getValue<string>(
      appId,
      'whatsapp_instance_name',
    );
    if (!instanceName) return { sent: false, reason: 'WHATSAPP_NOT_CONNECTED' };

    const businessName = await this.appSettingsService.getValue<string>(
      appId,
      'business_name',
      'kami',
    );

    /* await this.channelDispatcher.send(
      'whatsapp',
      phone,

      // V1
      buildOrderWhatsappText(
        order.customerName,
        order.orderNumber,
        order.status,
        businessName,
      ),

      // V2
      orderStatusWhatsapp({
        customerName: order.customerName,
        orderNumber: order.orderNumber,
        status: order.status,
        businessName,
      }),

      { instanceName },
    ); */

    try {
      await this.channelDispatcher.send(
        'whatsapp',
        phone,
        orderStatusWhatsapp({
          customerName: order.customerName,
          orderNumber: order.orderNumber,
          status: order.status,
          businessName,
        }),
        { instanceName },
      );
    } catch {
      return { sent: false, reason: 'SEND_FAILED' };
    }

    if (actor) {
      await this.auditService.log({
        appId,
        userId: actor.userId ?? null,
        action: AUDIT_ACTIONS.SEND_ORDER_WHATSAPP,
        entity: 'orders',
        entityId: id,
        after: {
          orderNumber: order.orderNumber,
          status: order.status,
          sentTo: phone,
        },
        ipAddress: actor.ipAddress ?? null,
      });
    }

    return { sent: true };
  }

  async getActiveOrders(appId: string) {
    const activeOrders = await this.db
      .select({
        id: schema.orders.id,
        orderNumber: schema.orders.orderNumber,
        totalAmount: schema.orders.totalAmount,
        finalAmount: schema.orders.finalAmount,
        status: schema.orders.status,
        dueDate: schema.orders.dueDate,
        customerName: schema.customers.name,
        customerPhone: schema.customers.phone,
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
          sql`${schema.orders.status} NOT IN ('DONE', 'CANCELLED')`, // semua selain DONE, Cancelled
        ),
      )
      .orderBy(schema.orders.dueDate); // ✅ urutkan by due date — yang mau jatuh tempo duluan

    return {
      message: 'Active orders successfully retrieved.',
      data: activeOrders.map((o) => ({
        ...o,
        totalAmount: Number(o.totalAmount),
      })),
    };
  }

  // tambahan di orders.service.ts
  async getStatusTimeline(appId: string, id: string) {
    const order = await this.db
      .select({
        id: schema.orders.id,
        orderNumber: schema.orders.orderNumber,
        status: schema.orders.status,
        createdAt: schema.orders.createdAt,
        dueDate: schema.orders.dueDate,
        assignedTeamMemberName: schema.teamMembers.name,
      })
      .from(schema.orders)
      .leftJoin(
        schema.teamMembers,
        eq(schema.orders.teamMemberId, schema.teamMembers.id),
      )
      .where(and(eq(schema.orders.id, id), eq(schema.orders.appId, appId)))
      .limit(1);

    if (!order[0]) throw new NotFoundException('Order not found.');

    const history = await this.db
      .select({
        before: schema.auditLogs.before,
        after: schema.auditLogs.after,
        createdAt: schema.auditLogs.createdAt,
        userName: schema.users.name,
        teamMemberName: schema.teamMembers.name,
      })
      .from(schema.auditLogs)
      .leftJoin(schema.users, eq(schema.auditLogs.userId, schema.users.id))
      .leftJoin(
        // asumsi teamMemberId gak tercatat langsung di auditLogs -- kalau iya, join ini gak akan match apa2, aman (left join)
        schema.teamMembers,
        eq(schema.auditLogs.userId, schema.teamMembers.userId),
      )
      .where(
        and(
          eq(schema.auditLogs.entity, 'orders'),
          eq(schema.auditLogs.entityId, id),
          eq(schema.auditLogs.action, AUDIT_ACTIONS.UPDATE_ORDER_STATUS),
        ),
      )
      .orderBy(schema.auditLogs.createdAt);

    return {
      message: 'Order status timeline retrieved.',
      data: {
        orderNumber: order[0].orderNumber,
        currentStatus: order[0].status,
        dueDate: order[0].dueDate,
        createdAt: order[0].createdAt,
        assignedTeamMember: order[0].assignedTeamMemberName ?? 'Unassigned',
        transitions: history.map((h) => ({
          from: (h.before as any)?.status ?? null,
          to: (h.after as any)?.status ?? null,
          // by: h.teamMemberName ?? h.userName ?? 'System/Agent',
          // loggedBy: h.userName ?? 'System/Agent',
          executedBy: h.teamMemberName ?? h.userName ?? 'System/Agent',
          loggedInAs: h.userName ?? null,
          timestamp: h.createdAt,
        })),
      },
    };
  }

  async trackOrder(orderNumber: string) {
    // Cari order by orderNumber
    const order = await this.db
      .select({
        id: schema.orders.id,
        orderNumber: schema.orders.orderNumber,
        status: schema.orders.status,
        paymentStatus: schema.orders.paymentStatus,
        dueDate: schema.orders.dueDate,
        createdAt: schema.orders.createdAt,
        customerName: schema.customers.name,
      })
      .from(schema.orders)
      .leftJoin(
        schema.customers,
        eq(schema.orders.customerId, schema.customers.id),
      )
      .where(eq(schema.orders.orderNumber, orderNumber))
      .limit(1);

    if (!order[0]) throw new NotFoundException('Order not found.');

    // Ambil items
    const items = await this.db
      .select({
        itemName: schema.orderItems.itemName,
        qty: schema.orderItems.qty,
      })
      .from(schema.orderItems)
      .where(eq(schema.orderItems.orderId, order[0].id));

    // Ambil status history dari audit log
    const history = await this.db
      .select({
        action: schema.auditLogs.action,
        before: schema.auditLogs.before,
        after: schema.auditLogs.after,
        createdAt: schema.auditLogs.createdAt,
      })
      .from(schema.auditLogs)
      .where(
        and(
          eq(schema.auditLogs.entityId, order[0].id),
          eq(schema.auditLogs.entity, 'orders'),
        ),
      )
      .orderBy(schema.auditLogs.createdAt);

    return {
      message: 'Order tracking info retrieved.',
      data: {
        orderNumber: order[0].orderNumber,
        status: order[0].status,
        dueDate: order[0].dueDate,
        createdAt: order[0].createdAt,
        customerName: order[0].customerName ?? null,
        items: items.map((i) => ({
          itemName: i.itemName,
          qty: Number(i.qty),
        })),
        statusHistory: history.map((h) => ({
          status: (h.after as any)?.status ?? null,
          timestamp: h.createdAt,
        })),
      },
    };
  }

  async trackOrderByToken(trackingToken: string) {
    const order = await this.db
      .select({ orderNumber: schema.orders.orderNumber })
      .from(schema.orders)
      .where(eq(schema.orders.trackingToken, trackingToken))
      .limit(1);

    if (!order[0]) throw new NotFoundException('Tracking token not found.');

    return this.trackOrder(order[0].orderNumber);
  }

  async getReceiptData(appId: string, id: string) {
    // Ambil order + customer sekaligus
    const order = await this.db
      .select({
        id: schema.orders.id,
        orderNumber: schema.orders.orderNumber,
        trackingToken: schema.orders.trackingToken,
        status: schema.orders.status,
        totalAmount: schema.orders.totalAmount,
        discountAmount: schema.orders.discountAmount,
        finalAmount: schema.orders.finalAmount,
        promoId: schema.orders.promoId,
        totalCogs: schema.orders.totalCogs,
        paymentMethod: schema.orders.paymentMethod,
        paymentStatus: schema.orders.paymentStatus,
        dueDate: schema.orders.dueDate,
        createdAt: schema.orders.createdAt,
        metadata: schema.orders.metadata,
        customerName: schema.customers.name,
        customerPhone: schema.customers.phone,
        teamMemberName: schema.teamMembers.name,
        handledByUserName: schema.users.name,
      })
      .from(schema.orders)
      .leftJoin(
        schema.customers,
        eq(schema.orders.customerId, schema.customers.id),
      )
      .leftJoin(
        schema.teamMembers,
        eq(schema.orders.teamMemberId, schema.teamMembers.id),
      )
      .leftJoin(schema.users, eq(schema.orders.handledBy, schema.users.id))
      .where(and(eq(schema.orders.id, id), eq(schema.orders.appId, appId)))
      .limit(1);

    if (!order[0]) throw new NotFoundException('Order not found.');

    const o = order[0];

    // ─── TARUH DI SINI — setelah const o = order[0] ───────────────────
    let promoName: string | null = null;
    if (o.promoId) {
      const promo = await this.db
        .select({ name: schema.promos.name, code: schema.promos.code })
        .from(schema.promos)
        .where(eq(schema.promos.id, o.promoId))
        .limit(1);
      promoName = promo[0]?.name ?? null;
    }

    // Ambil order items
    const items = await this.db
      .select({
        itemName: schema.orderItems.itemName,
        qty: schema.orderItems.qty,
        price: schema.orderItems.price,
        subtotal: schema.orderItems.subtotal,
      })
      .from(schema.orderItems)
      .where(eq(schema.orderItems.orderId, id));

    // Ambil app settings untuk info bisnis
    const settings = await this.db
      .select({ key: schema.appSettings.key, value: schema.appSettings.value })
      .from(schema.appSettings)
      .where(eq(schema.appSettings.appId, appId));

    // Convert settings array → map
    const settingsMap = settings.reduce<Record<string, unknown>>((acc, s) => {
      acc[s.key] = s.value;
      return acc;
    }, {});

    return {
      message: 'Receipt data successfully retrieved.',
      data: {
        business: {
          name: settingsMap['business_name'] ?? 'Business Name',
          address: settingsMap['business_address'] ?? null,
          phone: settingsMap['business_phone'] ?? null,
          footer: settingsMap['receipt_footer'] ?? 'Thank you for your order!',
        },
        order: {
          orderNumber: o.orderNumber,
          trackingToken: o.trackingToken,
          status: o.status,
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          dueDate: o.dueDate,
          createdAt: o.createdAt,
          note: (o.metadata as { note?: string } | null)?.note ?? null,
          handledByName: o.teamMemberName ?? o.handledByUserName ?? null,
        },
        customer: {
          name: o.customerName ?? null,
          phone: o.customerPhone ?? null,
        },
        items: items.map((i) => ({
          itemName: i.itemName,
          qty: Number(i.qty),
          price: Number(i.price),
          subtotal: Number(i.subtotal),
        })),
        summary: {
          subtotal: Number(o.totalAmount),
          discountAmount: Number(o.discountAmount ?? 0),
          promoName, // "Diskon Lebaran 20%" atau null
          total: Number(o.finalAmount ?? o.totalAmount),
        },
      },
    };
  }
}
