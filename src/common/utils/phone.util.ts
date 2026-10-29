// cotebek/src/common/utils/phone.util.ts
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
}

export function parseNumbers(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw : String(raw ?? '').split(/[\s,;]+/);
  return list.map((n) => normalizePhone(String(n))).filter(Boolean);
}
