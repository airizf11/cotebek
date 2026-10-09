// cotebek/src/product-feedback/product-feedback.service.ts
import {
  Inject,
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DRIZZLE } from 'src/database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from 'src/database/schema';
import { eq, and, desc, isNull } from 'drizzle-orm';
import {
  CreateProductFeedbackDto,
  FeedbackTarget,
} from './dto/create-product-feedback.dto';
import { AuditService } from 'src/common/services/audit.service';
import { AUDIT_ACTIONS } from 'src/common/constants/enums.constant';

@Injectable()
export class ProductFeedbackService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private auditService: AuditService,
  ) {}

  async create(
    appId: string,
    userId: string,
    role: string,
    dto: CreateProductFeedbackDto,
    ipAddress?: string | null,
  ) {
    const [row] = await this.db
      .insert(schema.productFeedback)
      .values({
        appId,
        target: dto.target,
        source: 'APP',
        submittedBy: userId,
        submittedRole: role,
        ratings: dto.ratings ?? {},
        message: dto.message,
      })
      .returning();

    await this.auditService.log({
      appId,
      userId,
      action: AUDIT_ACTIONS.CREATE_PRODUCT_FEEDBACK,
      entity: 'product_feedback',
      entityId: row.id,
      after: { target: dto.target, submittedRole: role },
      ipAddress: ipAddress ?? null,
    });

    return { message: 'Feedback recorded.', data: { id: row.id } };
  }

  async createFromForm(payload: {
    email?: string;
    ratings?: Record<string, number>;
    message?: string;
  }) {
    let submittedBy: string | null = null;
    if (payload.email) {
      const user = await this.db
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.email, payload.email))
        .limit(1);
      submittedBy = user[0]?.id ?? null;
    }

    const [row] = await this.db
      .insert(schema.productFeedback)
      .values({
        appId: null,
        target: 'COTE',
        source: 'GOOGLE_FORM',
        submittedBy,
        submittedEmailRaw: payload.email,
        submittedRole: 'EXTERNAL',
        ratings: payload.ratings ?? {},
        message: payload.message,
      })
      .returning();

    return { message: 'Feedback recorded.', data: { id: row.id } };
  }

  private maskRow(row: typeof schema.productFeedback.$inferSelect) {
    const { submittedBy, submittedEmailRaw, ...rest } = row;
    return rest;
  }

  async findForCote() {
    const rows = await this.db
      .select()
      .from(schema.productFeedback)
      .where(eq(schema.productFeedback.target, 'COTE'))
      .orderBy(desc(schema.productFeedback.createdAt));

    return { message: 'CoTE feedback retrieved.', data: rows };
  }

  async findForBusiness(appId: string) {
    const rows = await this.db
      .select()
      .from(schema.productFeedback)
      .where(
        and(
          eq(schema.productFeedback.target, 'BUSINESS'),
          eq(schema.productFeedback.appId, appId),
        ),
      )
      .orderBy(desc(schema.productFeedback.createdAt));

    return {
      message: 'Business feedback retrieved.',
      data: rows.map((r) => this.maskRow(r)),
    };
  }

  async findMine(userId: string) {
    const rows = await this.db
      .select()
      .from(schema.productFeedback)
      .where(eq(schema.productFeedback.submittedBy, userId))
      .orderBy(desc(schema.productFeedback.createdAt));

    return { message: 'Your feedback submissions retrieved.', data: rows };
  }

  async reveal(id: string, reason: string, superadminUserId: string) {
    if (!reason || reason.trim().length === 0) {
      throw new BadRequestException('A reason is required to reveal identity.');
    }

    const [row] = await this.db
      .select()
      .from(schema.productFeedback)
      .where(eq(schema.productFeedback.id, id))
      .limit(1);

    if (!row) throw new NotFoundException('Feedback not found.');

    await this.auditService.log({
      appId: row.appId,
      userId: superadminUserId,
      action: AUDIT_ACTIONS.REVEAL_PRODUCT_FEEDBACK_IDENTITY,
      entity: 'product_feedback_reveal',
      entityId: id,
      after: { reason },
    });

    return { message: 'Identity revealed.', data: row };
  }

  async updateStatus(id: string, status: 'OPEN' | 'IN_PROGRESS' | 'DONE') {
    const [row] = await this.db
      .update(schema.productFeedback)
      .set({ status })
      .where(eq(schema.productFeedback.id, id))
      .returning();

    if (!row) throw new NotFoundException('Feedback not found.');

    await this.auditService.log({
      appId: row.appId,
      action: AUDIT_ACTIONS.UPDATE_PRODUCT_FEEDBACK_STATUS,
      entity: 'product_feedback',
      entityId: id,
      after: { status },
    });

    return { message: 'Status updated.', data: row };
  }
}
