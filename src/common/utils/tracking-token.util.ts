// cotebek/src/common/utils/tracking-token.util.ts
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schema';
import { eq } from 'drizzle-orm';
import { TrackingWordsService } from '../services/tracking-words.service';

function randomSuffix(length = 6): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function generateTrackingToken(
  db: NodePgDatabase<typeof schema>,
  wordsService: TrackingWordsService,
): Promise<string> {
  const MAX_ATTEMPTS = 5;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const token = `${wordsService.getRandomWord()}-${randomSuffix()}`;

    const existing = await db
      .select({ id: schema.orders.id })
      .from(schema.orders)
      .where(eq(schema.orders.trackingToken, token))
      .limit(1);

    if (!existing[0]) return token;
  }

  throw new Error('Failed to generate unique tracking token after retries.');
}
