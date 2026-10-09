// cotebek/src/agent/redact.util.ts
export const HIDDEN_KEYS = new Set([
  'phone',
  'email',
  'addressDetail',
  'village',
  'district',
  'postalCode',
  'trackingToken',
  'key',
  'keyHash',
  'ipAddress',
]);

/** deep copy without sensitive fields; Dates become ISO strings */
export function stripHidden(
  v: unknown,
  hidden: Set<string> = HIDDEN_KEYS,
): unknown {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map((x) => stripHidden(x, hidden));
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .filter(([k]) => !hidden.has(k))
        .map(([k, x]) => [k, stripHidden(x, hidden)]),
    );
  }
  return v;
}
