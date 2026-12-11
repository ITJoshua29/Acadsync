/**
 * Returns a stable, display-safe UID made of digits only.
 *
 * Firebase UIDs are alphanumeric, so the UI shows a short numeric ID instead
 * of exposing the raw UID. When the UID has at least six digits we use the
 * first six; otherwise a deterministic hash fills the remaining places so the
 * label always shows exactly six numbers.
 */
export function numericUid(uid: string | null | undefined): string {
  const value = uid || '';
  const digits = value.replace(/\D/g, '');
  if (digits.length >= 6) return digits.slice(0, 6);

  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  const missing = 6 - digits.length;
  const suffix = String(hash % Math.pow(10, missing)).padStart(missing, '0');
  return digits + suffix;
}
