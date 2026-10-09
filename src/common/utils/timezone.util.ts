// cotebek/src/common/utils/timezone.util.ts
import { BadRequestException } from '@nestjs/common';
import { SQL, gte, lte } from 'drizzle-orm';

/** IANA timezone name — dipake buat cron & konfigurasi lain yang butuh nama zona, bukan offset string. */
export const APP_TIMEZONE = 'Asia/Jakarta';

/** Offset string tetap buat WIB. Indonesia gak kenal daylight saving, jadi ini aman dihardcode. */
const WIB_OFFSET = '+07:00';

function extractDatePart(dateStr: string): string {
  const match = dateStr.match(/^\d{4}-\d{2}-\d{2}/);
  if (!match) {
    throw new BadRequestException(
      `Invalid date format: "${dateStr}". Use YYYY-MM-DD.`,
    );
  }
  return match[0];
}

/** Awal hari (00:00:00.000) di WIB, sebagai instant UTC yang presisi — gak peduli timezone container. */
export function wibStartOfDay(dateStr: string): Date {
  // return new Date(`${dateStr}T00:00:00${WIB_OFFSET}`);
  return new Date(`${extractDatePart(dateStr)}T00:00:00${WIB_OFFSET}`);
}

/** Akhir hari (23:59:59.999) di WIB, sebagai instant UTC yang presisi. */
export function wibEndOfDay(dateStr: string): Date {
  // return new Date(`${dateStr}T23:59:59.999${WIB_OFFSET}`);
  return new Date(`${extractDatePart(dateStr)}T23:59:59.999${WIB_OFFSET}`);
}

/** Filter range tanggal WIB-aware buat kolom timestamp manapun. Drop-in replacement buat semua `buildDateFilters` yang tersebar. */
export function buildWibDateFilters(
  column: Parameters<typeof gte>[0],
  startDate?: string,
  endDate?: string,
): SQL[] {
  const filters: SQL[] = [];
  if (startDate) filters.push(gte(column, wibStartOfDay(startDate)));
  if (endDate) filters.push(lte(column, wibEndOfDay(endDate)));
  return filters;
}

/** Format timestamp ASLI (misal `tx.createdAt`) buat ditampilin dalam WIB — beda dari format tanggal-doang di bawah. */
export function formatWibDateTime(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: APP_TIMEZONE,
  }).format(date);
}
