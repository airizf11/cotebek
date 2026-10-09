// cotebek/src/notification-channels/channel-link.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE } from 'src/database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from 'src/database/schema';
import { and, eq, gt, inArray, isNull } from 'drizzle-orm';
import { AppSettingsService } from 'src/app-settings/app-settings.service';
import { AuditService } from 'src/common/services/audit.service';
import { AUDIT_ACTIONS } from 'src/common/constants/enums.constant';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L, biar gak ketuker pas diketik
const CODE_LENGTH = 8;
const EXPIRY_MINUTES = 10;

@Injectable()
export class ChannelLinkService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private appSettingsService: AppSettingsService,
    private auditService: AuditService,
  ) {}

  private generateCode(): string {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return code;
  }

  async createLinkCode(
    appId: string,
    channel: string,
    userId?: string | null,
    ipAddress?: string | null,
  ): Promise<{ data: { code: string; expiresInMinutes: number } }> {
    const expiresAt = new Date(Date.now() + EXPIRY_MINUTES * 60 * 1000);

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = this.generateCode();
      try {
        await this.db
          .insert(schema.channelLinkCodes)
          .values({ appId, channel, code, expiresAt });

        await this.auditService.log({
          appId,
          userId: userId ?? null,
          action: AUDIT_ACTIONS.CREATE_CHANNEL_LINK_CODE,
          entity: 'notification_channels',
          after: { channel, expiresInMinutes: EXPIRY_MINUTES },
          ipAddress: ipAddress ?? null,
        });
        return { data: { code, expiresInMinutes: EXPIRY_MINUTES } };
      } catch (err: any) {
        if (err.code !== '23505') throw err; // bukan unique-collision, lempar apa adanya
        // collision, coba lagi kode baru
      }
    }
    throw new Error('Failed to generate a unique link code after 5 attempts.');
  }

  async consumeLinkCode(
    code: string,
    channel: string,
    target: string,
    actorId?: string,
  ): Promise<string | null> {
    const [row] = await this.db
      .update(schema.channelLinkCodes)
      .set({ consumedAt: new Date() })
      .where(
        and(
          eq(schema.channelLinkCodes.code, code),
          eq(schema.channelLinkCodes.channel, channel),
          isNull(schema.channelLinkCodes.consumedAt),
          gt(schema.channelLinkCodes.expiresAt, new Date()),
        ),
      )
      .returning({ appId: schema.channelLinkCodes.appId });

    if (!row) return null;

    /* await this.db
      .update(schema.channelLinkCodes)
      .set({ consumedAt: new Date() })
      .where(eq(schema.channelLinkCodes.id, row.id)); */

    await this.appSettingsService.upsert(row.appId, {
      key: `${channel}_chat_id`,
      value: target,
    });

    if (actorId) {
      await this.appSettingsService.upsert(row.appId, {
        key: `${channel}_admin_user_id`,
        value: actorId,
      });
    }

    await this.auditService.log({
      appId: row.appId,
      action: AUDIT_ACTIONS.LINK_NOTIFICATION_CHANNEL,
      entity: 'notification_channels',
      after: {
        channel,
        chatId: target,
        linkedByExternalUserId: actorId ?? null,
      },
    });

    return row.appId;
  }

  async getChatId(appId: string, channel: string): Promise<string | null> {
    const value = await this.appSettingsService.getValue<string>(
      appId,
      `${channel}_chat_id`,
    );
    return value ?? null;
  }

  async findAppIdByChatId(
    channel: string,
    chatId: string,
  ): Promise<string | null> {
    const rows = await this.db
      .select({
        appId: schema.appSettings.appId,
        value: schema.appSettings.value,
      })
      .from(schema.appSettings)
      .where(eq(schema.appSettings.key, `${channel}_chat_id`));

    const match = rows.find(
      (r) => String(r.value).replace(/^"|"$/g, '') === chatId,
    );
    return match?.appId ?? null;
  }

  async findAppsByChatId(
    channel: string,
    chatId: string,
  ): Promise<Array<{ appId: string; name: string }>> {
    const rows = await this.db
      .select({
        appId: schema.appSettings.appId,
        value: schema.appSettings.value,
        appName: schema.apps.name,
      })
      .from(schema.appSettings)
      .innerJoin(schema.apps, eq(schema.appSettings.appId, schema.apps.id))
      .where(
        and(
          eq(schema.appSettings.key, `${channel}_chat_id`),
          eq(schema.apps.isActive, true),
        ),
      );

    const linked = rows.filter(
      (r) => String(r.value).replace(/^"|"$/g, '') === chatId,
    );

    const result = await Promise.all(
      linked.map(async (r) => {
        const businessName = await this.appSettingsService.getValue<string>(
          r.appId,
          'business_name',
          '',
        );
        return { appId: r.appId, name: businessName || r.appName };
      }),
    );

    return result.sort((a, b) =>
      a.name.localeCompare(b.name, 'id', { sensitivity: 'base' }),
    );
  }

  async unlink(
    appId: string,
    channel: string,
    actor?: {
      userId?: string | null;
      ipAddress?: string | null;
      telegramUserId?: string | null;
    },
  ): Promise<{ unlinked: boolean }> {
    const keys = [`${channel}_chat_id`, `${channel}_admin_user_id`];
    const existing = await this.db
      .select({ key: schema.appSettings.key, value: schema.appSettings.value })
      .from(schema.appSettings)
      .where(
        and(
          eq(schema.appSettings.appId, appId),
          inArray(schema.appSettings.key, keys),
        ),
      );

    if (existing.length === 0) return { unlinked: false };

    await this.db
      .delete(schema.appSettings)
      .where(
        and(
          eq(schema.appSettings.appId, appId),
          inArray(schema.appSettings.key, keys),
        ),
      );

    const chatRow = existing.find((r) => r.key === `${channel}_chat_id`);
    await this.auditService.log({
      appId,
      userId: actor?.userId ?? null,
      action: AUDIT_ACTIONS.UNLINK_NOTIFICATION_CHANNEL,
      entity: 'notification_channels',
      before: { channel, chatId: chatRow ? chatRow.value : null },
      after: {
        channel,
        via: actor?.telegramUserId ? 'telegram' : 'api',
        telegramUserId: actor?.telegramUserId ?? null,
      },
      ipAddress: actor?.ipAddress ?? null,
    });

    return { unlinked: true };
  }
}
