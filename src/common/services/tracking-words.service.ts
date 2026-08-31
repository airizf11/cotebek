// cotebek/src/common/services/tracking-words.service.ts
import { Injectable, Inject, OnModuleInit, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { DRIZZLE } from '../../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schema';
import { eq } from 'drizzle-orm';

@Injectable()
export class TrackingWordsService implements OnModuleInit {
  private readonly logger = new Logger(TrackingWordsService.name);
  private words: string[] = [];

  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async onModuleInit() {
    await this.reload();
  }

  @Interval(6 * 60 * 60 * 1000) // 6 jam
  async reload() {
    const rows = await this.db
      .select({ word: schema.trackingWords.word })
      .from(schema.trackingWords)
      .where(eq(schema.trackingWords.isActive, true));

    if (rows.length === 0) {
      this.logger.warn(
        'No active tracking words found in DB. Keeping previous cache.',
      );
      return;
    }

    this.words = rows.map((r) => r.word);
    this.logger.log(`Tracking words reloaded: ${this.words.length} words.`);
  }

  getRandomWord(): string {
    if (this.words.length === 0) {
      // fallback kalau tabel kebetulan kosong pas startup — cegah token rusak
      return 'order';
    }
    return this.words[Math.floor(Math.random() * this.words.length)];
  }
}
