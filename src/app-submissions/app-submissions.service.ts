// cotebek/src/app-submissions/app-submissions.service.ts
import {
  Inject,
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { eq, and } from 'drizzle-orm';
import * as crypto from 'crypto';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { RejectSubmissionDto } from './dto/reject-submission.dto';
import { ApproveSubmissionDto } from './dto/approve-submission.dto';
import {
  APP_ROLES,
  AUDIT_ACTIONS,
  JOIN_STATUS,
} from 'src/common/constants/enums.constant';
import { AuditService } from 'src/common/services/audit.service';
import { generateApiKey } from 'src/common/utils/api-key.util';

@Injectable()
export class AppSubmissionsService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private auditService: AuditService,
  ) {}

  async create(
    userId: string,
    dto: CreateSubmissionDto,
    ipAddress?: string | null,
  ) {
    const existingOwnership = await this.db
      .select({ id: schema.userApps.id })
      .from(schema.userApps)
      .where(
        and(
          eq(schema.userApps.userId, userId),
          eq(schema.userApps.status, JOIN_STATUS.ACTIVE),
        ),
      )
      .limit(1);

    if (existingOwnership[0]) {
      throw new ConflictException(
        'You already have an active app. Contact admin for additional apps.',
      );
    }

    const existingPending = await this.db
      .select({ id: schema.appSubmissions.id })
      .from(schema.appSubmissions)
      .where(
        and(
          eq(schema.appSubmissions.userId, userId),
          eq(schema.appSubmissions.status, 'PENDING'),
        ),
      )
      .limit(1);

    if (existingPending[0]) {
      throw new ConflictException('You already have a pending submission.');
    }

    const created = await this.db
      .insert(schema.appSubmissions)
      .values({
        userId,
        businessName: dto.businessName,
        businessType: dto.businessType,
        shortDescription: dto.shortDescription,
      })
      .returning();

    await this.auditService.log({
      appId: null,
      userId,
      action: AUDIT_ACTIONS.CREATE_APP_SUBMISSION,
      entity: 'appSubmissions',
      entityId: created[0].id,
      before: null,
      after: {
        businessName: dto.businessName,
        businessType: dto.businessType,
      },
      ipAddress: ipAddress ?? null,
    });

    return {
      message: 'Submission received. Waiting for approval.',
      data: created[0],
    };
  }

  async getMyStatus(userId: string) {
    const rows = await this.db
      .select()
      .from(schema.appSubmissions)
      .where(eq(schema.appSubmissions.userId, userId))
      .orderBy(schema.appSubmissions.createdAt);

    return { message: 'Submission status retrieved.', data: rows };
  }

  async findAllPending() {
    const rows = await this.db
      .select({
        id: schema.appSubmissions.id,
        businessName: schema.appSubmissions.businessName,
        businessType: schema.appSubmissions.businessType,
        shortDescription: schema.appSubmissions.shortDescription,
        userEmail: schema.users.email,
        userName: schema.users.name,
        createdAt: schema.appSubmissions.createdAt,
      })
      .from(schema.appSubmissions)
      .innerJoin(
        schema.users,
        eq(schema.appSubmissions.userId, schema.users.id),
      )
      .where(eq(schema.appSubmissions.status, 'PENDING'));

    return { message: 'Pending submissions retrieved.', data: rows };
  }

  async approve(
    submissionId: string,
    reviewerId: string,
    dto: ApproveSubmissionDto,
    ipAddress?: string | null,
  ) {
    const submission = await this.db
      .select()
      .from(schema.appSubmissions)
      .where(eq(schema.appSubmissions.id, submissionId))
      .limit(1);

    if (!submission[0]) throw new NotFoundException('Submission not found.');
    if (submission[0].status !== 'PENDING')
      throw new BadRequestException('Submission already reviewed.');

    const s = submission[0];

    // V1
    // const generatedApiKey = 'app_' + crypto.randomBytes(16).toString('hex');
    // V2
    const { rawKey, keyHash, keyPrefix } = generateApiKey();

    const result = await this.db.transaction(async (tx) => {
      const newApp = await tx
        .insert(schema.apps)
        .values({ name: s.businessName })
        .returning();

      const appId = newApp[0].id;

      await tx.insert(schema.apiKeys).values({
        appId,
        label: 'default',
        keyHash,
        keyPrefix,
      });

      await tx.insert(schema.userApps).values({
        userId: s.userId,
        appId,
        // role: APP_ROLES.ADMIN,
        role: APP_ROLES.OWNER,
        status: JOIN_STATUS.ACTIVE,
      });

      const adminUrlValue =
        dto.adminUrl?.trim() ||
        'Sedang disiapkan, info menyusul lewat WhatsApp.';

      const settingsToInsert = [
        { appId, key: 'order_prefix', value: 'ORD' },
        { appId, key: 'tx_prefix', value: 'TRX' },
        { appId, key: 'business_name', value: s.businessName },
        { appId, key: 'business_type', value: s.businessType },
        { appId, key: 'admin_url', value: adminUrlValue },
      ];
      if (s.shortDescription) {
        settingsToInsert.push({
          appId,
          key: 'business_description',
          value: s.shortDescription,
        });
      }

      await tx.insert(schema.appSettings).values(settingsToInsert);

      await tx
        .update(schema.appSubmissions)
        .set({
          status: 'APPROVED',
          reviewedBy: reviewerId,
          reviewedAt: new Date(),
          resultingAppId: appId,
        })
        .where(eq(schema.appSubmissions.id, submissionId));

      return newApp[0];
    });

    // return { message: 'Submission approved and app created.', data: result };

    await this.auditService.log({
      appId: result.id,
      userId: reviewerId,
      action: AUDIT_ACTIONS.APPROVE_APP_SUBMISSION,
      entity: 'appSubmissions',
      entityId: submissionId,
      before: { status: 'PENDING' },
      after: { status: 'APPROVED', resultingAppId: result.id },
      ipAddress: ipAddress ?? null,
    });

    return {
      message:
        'Submission approved and app created. Save the API key now — it will not be shown again.',
      data: { ...result, apiKey: rawKey },
    };
  }

  async reject(
    submissionId: string,
    reviewerId: string,
    dto: RejectSubmissionDto,
    ipAddress?: string | null,
  ) {
    const submission = await this.db
      .select()
      .from(schema.appSubmissions)
      .where(eq(schema.appSubmissions.id, submissionId))
      .limit(1);

    if (!submission[0]) throw new NotFoundException('Submission not found.');
    if (submission[0].status !== 'PENDING')
      throw new BadRequestException('Submission already reviewed.');

    await this.db
      .update(schema.appSubmissions)
      .set({
        status: 'REJECTED',
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
        rejectionReason: dto.reason,
      })
      .where(eq(schema.appSubmissions.id, submissionId));

    await this.auditService.log({
      appId: null,
      userId: reviewerId,
      action: AUDIT_ACTIONS.REJECT_APP_SUBMISSION,
      entity: 'appSubmissions',
      entityId: submissionId,
      before: { status: 'PENDING' },
      after: { status: 'REJECTED', reason: dto.reason },
      ipAddress: ipAddress ?? null,
    });

    return { message: 'Submission rejected.' };
  }

  async setAdminUrl(
    submissionId: string,
    adminUrl: string,
    actorUserId?: string | null,
    ipAddress?: string | null,
  ) {
    const submission = await this.db
      .select()
      .from(schema.appSubmissions)
      .where(eq(schema.appSubmissions.id, submissionId))
      .limit(1);

    if (!submission[0]) throw new NotFoundException('Submission not found.');
    if (!submission[0].resultingAppId)
      throw new BadRequestException('Submission has not been approved yet.');

    const appId = submission[0].resultingAppId;

    const existing = await this.db
      .select()
      .from(schema.appSettings)
      .where(
        and(
          eq(schema.appSettings.appId, appId),
          eq(schema.appSettings.key, 'admin_url'),
        ),
      )
      .limit(1);

    if (existing[0]) {
      await this.db
        .update(schema.appSettings)
        .set({ value: adminUrl })
        .where(
          and(
            eq(schema.appSettings.appId, appId),
            eq(schema.appSettings.key, 'admin_url'),
          ),
        );
    } else {
      await this.db
        .insert(schema.appSettings)
        .values({ appId, key: 'admin_url', value: adminUrl });
    }

    await this.auditService.log({
      appId,
      userId: actorUserId ?? null,
      action: AUDIT_ACTIONS.UPDATE_APP_SUBMISSION,
      entity: 'appSettings',
      entityId: null,
      before: existing[0] ? { value: existing[0].value } : null,
      after: { key: 'admin_url', value: adminUrl },
      ipAddress: ipAddress ?? null,
    });

    return { message: 'Admin URL updated.' };
  }
}
