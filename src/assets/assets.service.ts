// cotebek/src/assets/assets.service.ts
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { eq, desc, and, isNull } from 'drizzle-orm';
import { CreateAssetDto } from './dto/create-asset.dto';
import { AuditService } from 'src/common/services/audit.service';
import { AUDIT_ACTIONS } from 'src/common/constants/enums.constant';

@Injectable()
export class AssetsService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private auditService: AuditService,
  ) {}

  async create(
    appId: string,
    dto: CreateAssetDto,
    userId?: string | null,
    ipAddress?: string | null,
  ) {
    const [row] = await this.db
      .insert(schema.assets)
      .values({
        appId,
        name: dto.name,
        purchaseCost: dto.purchaseCost.toString(),
        purchaseDate: new Date(dto.purchaseDate),
        usefulLifeMonths: dto.usefulLifeMonths,
        salvageValue: (dto.salvageValue ?? 0).toString(),
        linkedTransactionIds: dto.linkedTransactionIds ?? [],
      })
      .returning();

    await this.auditService.log({
      appId,
      userId: userId ?? null,
      action: AUDIT_ACTIONS.CREATE_ASSET,
      entity: 'assets',
      entityId: row.id,
      after: {
        name: dto.name,
        purchaseCost: dto.purchaseCost,
        usefulLifeMonths: dto.usefulLifeMonths,
      },
      ipAddress: ipAddress ?? null,
    });

    return { message: 'Asset successfully recorded.', data: row };
  }

  async findAll(appId: string) {
    const rows = await this.db
      .select()
      .from(schema.assets)
      .where(
        and(eq(schema.assets.appId, appId), isNull(schema.assets.deletedAt)),
      )
      .orderBy(desc(schema.assets.purchaseDate));
    return { message: 'Assets successfully retrieved.', data: rows };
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
      .from(schema.assets)
      .where(and(eq(schema.assets.id, id), eq(schema.assets.appId, appId)))
      .limit(1);

    if (!record[0]) throw new NotFoundException('Asset not found.');
    if (record[0].deletedAt) {
      throw new BadRequestException('Asset already deleted.');
    }

    await this.db
      .update(schema.assets)
      .set({ deletedAt: new Date() })
      .where(and(eq(schema.assets.id, id), eq(schema.assets.appId, appId)));

    await this.auditService.log({
      appId,
      userId: userId ?? null,
      action: AUDIT_ACTIONS.DELETE_ASSET,
      entity: 'assets',
      entityId: id,
      before: { ...record[0], purchaseCost: Number(record[0].purchaseCost) },
      after: { deleted: true, reason: reason ?? null },
      ipAddress: ipAddress ?? null,
    });

    return { message: 'Asset successfully deleted.' };
  }
}
