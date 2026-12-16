/**
 * Returns a stable, display-safe Admin ID made of exactly ten digits.
 *
 * Firebase UIDs are alphanumeric, so the UI shows a numeric ID instead of
 * exposing the raw UID. When the UID has at least ten digits we use the first
 * ten; otherwise a deterministic hash fills the remaining places so the label
 * always shows exactly ten numbers.
 */
export function adminIdFromUid(uid: string | null | undefined): string {
  const value = uid || '';
  const digits = value.replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(0, 10);

  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  const missing = 10 - digits.length;
  const suffix = String(hash % Math.pow(10, missing)).padStart(missing, '0');
  return digits + suffix;
}
