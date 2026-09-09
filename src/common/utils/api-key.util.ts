// cotebek/src/common/utils/api-key.util.ts
import * as crypto from 'crypto';

const KEY_PREFIX = 'cote_api_';

export function generateApiKey(): {
  rawKey: string;
  keyHash: string;
  keyPrefix: string;
} {
  const random = crypto.randomBytes(32).toString('hex');

  // Ini REAL VALUE / API key yang nantinya diberikan ke user
  const rawKey = `${KEY_PREFIX}${random}`;

  // Baru di-hash untuk disimpan di database
  const keyHash = hashApiKey(rawKey);

  // log
  console.log('=================================');
  console.log('NEW API KEY GENERATED');
  console.log('Raw API Key:', rawKey);
  console.log('API Key Hash:', keyHash);
  console.log('API Key Prefix:', rawKey.slice(0, 12));
  console.log('=================================');

  return {
    rawKey,
    keyHash: hashApiKey(rawKey),
    keyPrefix: rawKey.slice(0, 12),
  };
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

export function generateJoinCode(): string {
  // gampang dibaca/ditik manual, hindari karakter ambigu (0/O, 1/I)
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[crypto.randomInt(chars.length)];
  }
  return code;
}
