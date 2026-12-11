/**
 * Student IDs are 8 digits: the first four are the current year, the last four
 * are random. Example for 2026: 20261234.
 */
export const STUDENT_LOGIN_DOMAIN = '@students.acadsync.app';

export function generateStudentId(date = new Date()): string {
  const year = date.getFullYear();
  const suffix = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${year}${suffix}`;
}

/** Firebase Auth still needs an email, so the ID is expanded into a stable one. */
export function studentLoginEmail(studentId: string): string {
  return `${studentId.trim()}${STUDENT_LOGIN_DOMAIN}`;
}

export function isStudentId(value: string): boolean {
  return /^\d{8}$/.test(value.trim());
}
