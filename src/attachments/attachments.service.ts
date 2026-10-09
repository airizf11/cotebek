// cotebek/src/attachments/attachments.service.ts
import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { DRIZZLE } from 'src/database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, eq, desc } from 'drizzle-orm';
import * as schema from 'src/database/schema';
import * as fs from 'fs';
import { AuditService } from 'src/common/services/audit.service';
import { AUDIT_ACTIONS } from 'src/common/constants/enums.constant';

@Injectable()
export class AttachmentsService {
  private readonly logger = new Logger(AttachmentsService.name);
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private readonly auditService: AuditService,
  ) {}

  private async isElevated(appId: string, userId: string): Promise<boolean> {
    const membership = await this.db
      .select({ role: schema.userApps.role })
      .from(schema.userApps)
      .where(
        and(
          eq(schema.userApps.userId, userId),
          eq(schema.userApps.appId, appId),
        ),
      )
      .limit(1);
    const role = membership[0]?.role;
    return role === 'DEV' || role === 'OWNER' || role === 'ADMIN';
  }

  async create(
    appId: string,
    uploadedBy: string,
    file: Express.Multer.File,
    note?: string,
    ipAddress?: string | null,
  ) {
    const [record] = await this.db
      .insert(schema.attachments)
      .values({
        appId,
        uploadedBy,
        fileName: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
        storagePath: file.path,
        note: note ?? null,
      })
      .returning();

    await this.auditService.log({
      appId,
      userId: uploadedBy,
      action: AUDIT_ACTIONS.UPLOAD_ATTACHMENT,
      entity: 'attachments',
      entityId: record.id,
      before: null,
      after: {
        originalName: record.originalName,
        fileSize: record.fileSize,
        note: record.note,
      },
      ipAddress: ipAddress ?? null,
    });

    return { message: 'File uploaded successfully.', data: record };
  }

  async findAll(appId: string, userId: string) {
    const elevated = await this.isElevated(appId, userId);

    const data = await this.db
      .select({
        id: schema.attachments.id,
        originalName: schema.attachments.originalName,
        mimeType: schema.attachments.mimeType,
        fileSize: schema.attachments.fileSize,
        note: schema.attachments.note,
        createdAt: schema.attachments.createdAt,
        uploadedByName: schema.users.name,
      })
      .from(schema.attachments)
      .leftJoin(
        schema.users,
        eq(schema.attachments.uploadedBy, schema.users.id),
      )
      .where(
        elevated
          ? eq(schema.attachments.appId, appId)
          : and(
              eq(schema.attachments.appId, appId),
              eq(schema.attachments.uploadedBy, userId),
            ),
      )
      .orderBy(desc(schema.attachments.createdAt));

    return { message: 'Attachments retrieved.', data };
  }

  async findOneForAccess(appId: string, userId: string, id: string) {
    const elevated = await this.isElevated(appId, userId);
    const [attachment] = await this.db
      .select()
      .from(schema.attachments)
      .where(
        and(eq(schema.attachments.id, id), eq(schema.attachments.appId, appId)),
      )
      .limit(1);

    if (!attachment) throw new NotFoundException('File not found.');
    if (!elevated && attachment.uploadedBy !== userId) {
      throw new ForbiddenException('You do not have access to this file.');
    }
    return attachment;
  }

  async findPublicById(appId: string, id: string) {
    const [attachment] = await this.db
      .select()
      .from(schema.attachments)
      .where(
        and(eq(schema.attachments.id, id), eq(schema.attachments.appId, appId)),
      )
      .limit(1);
    if (!attachment) throw new NotFoundException('File not found.');
    return attachment;
  }

  async remove(
    appId: string,
    id: string,
    userId: string,
    ipAddress?: string | null,
  ) {
    const [attachment] = await this.db
      .select()
      .from(schema.attachments)
      .where(
        and(eq(schema.attachments.id, id), eq(schema.attachments.appId, appId)),
      )
      .limit(1);

    if (!attachment) throw new NotFoundException('File not found.');
    await this.db
      .delete(schema.attachments)
      .where(eq(schema.attachments.id, id));
    // V1
    // fs.unlink(attachment.storagePath, () => {});
    // V2
    fs.unlink(attachment.storagePath, (err) => {
      if (err) {
        this.logger.error(
          `Failed to delete file from disk: ${attachment.storagePath}`,
          err.stack,
        );
      }
    });

    await this.auditService.log({
      appId,
      userId,
      action: AUDIT_ACTIONS.DELETE_ATTACHMENT,
      entity: 'attachments',
      entityId: id,
      before: { originalName: attachment.originalName, note: attachment.note },
      after: null,
      ipAddress: ipAddress ?? null,
    });

    return { message: 'File deleted.' };
  }
}
