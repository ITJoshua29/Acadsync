/**
 * The "Forgot Student ID" flow lets a student look up their own ID by typing
 * the Gmail they registered with. Firestore cannot be queried by email from a
 * signed-out browser, so registration stores a small lookup document whose ID
 * is the SHA-256 hash of the lowercased Gmail. The email itself never appears
 * in the document path, and only single-document reads are allowed.
 */
export async function emailLookupKey(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const bytes = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Lookup document key for a Student ID. It lets sign-in and password reset
 * resolve a Student ID to the account's real email address without exposing
 * the numeric ID in a document path.
 */
export async function studentIdLookupKey(studentId: string): Promise<string> {
  return emailLookupKey(`acadsync:student-id:${studentId.trim()}`);
}
