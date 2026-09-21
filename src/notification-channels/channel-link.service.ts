// cotebek/src/notification-channels/channel-link.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE } from 'src/database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from 'src/database/schema';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { AppSettingsService } from 'src/app-settings/app-settings.service';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L, biar gak ketuker pas diketik
const CODE_LENGTH = 8;
const EXPIRY_MINUTES = 10;

@Injectable()
export class ChannelLinkService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private appSettingsService: AppSettingsService,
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
  ): Promise<{ data: { code: string; expiresInMinutes: number } }> {
    const expiresAt = new Date(Date.now() + EXPIRY_MINUTES * 60 * 1000);

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = this.generateCode();
      try {
        await this.db
          .insert(schema.channelLinkCodes)
          .values({ appId, channel, code, expiresAt });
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
  ): Promise<string | null> {
    const [row] = await this.db
      .select({
        id: schema.channelLinkCodes.id,
        appId: schema.channelLinkCodes.appId,
      })
      .from(schema.channelLinkCodes)
      .where(
        and(
          eq(schema.channelLinkCodes.code, code),
          eq(schema.channelLinkCodes.channel, channel),
          isNull(schema.channelLinkCodes.consumedAt),
          gt(schema.channelLinkCodes.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!row) return null;

    await this.db
      .update(schema.channelLinkCodes)
      .set({ consumedAt: new Date() })
      .where(eq(schema.channelLinkCodes.id, row.id));

    await this.appSettingsService.upsert(row.appId, {
      key: `${channel}_chat_id`,
      value: target,
    });

    return row.appId;
  }
}
