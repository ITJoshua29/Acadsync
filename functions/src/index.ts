import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/logger';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

initializeApp();

const auth = getAuth();
const db = getFirestore();

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

type SetPasswordData = {
  uid?: unknown;
  password?: unknown;
};

/**
 * Admin-only callable that sets a student's password with the Admin SDK.
 * The client SDK cannot change another account's password, so this operation
 * must stay server-side. The caller's role and the target's role are both
 * checked against Firestore before any credential is touched.
 */
export const adminSetStudentPassword = onCall(
  { region: 'us-central1', enforceAppCheck: false },
  async (request) => {
    const caller = request.auth;
    if (!caller) {
      throw new HttpsError('unauthenticated', 'You must be signed in.');
    }

    const { uid, password } = (request.data ?? {}) as SetPasswordData;
    if (typeof uid !== 'string' || !uid.trim()) {
      throw new HttpsError('invalid-argument', 'A student account is required.');
    }
    if (typeof password !== 'string') {
      throw new HttpsError('invalid-argument', 'A new password is required.');
    }
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      throw new HttpsError(
        'invalid-argument',
        `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`
      );
    }

    const callerSnap = await db.doc(`users/${caller.uid}`).get();
    if (!callerSnap.exists || callerSnap.get('role') !== 'admin') {
      logger.warn('Rejected password reset from a non-admin caller.', { callerUid: caller.uid });
      throw new HttpsError('permission-denied', 'Only an administrator can reset a student password.');
    }

    const targetUid = uid.trim();
    const targetSnap = await db.doc(`users/${targetUid}`).get();
    if (!targetSnap.exists) {
      throw new HttpsError('not-found', 'Student account not found.');
    }
    if (targetSnap.get('role') !== 'student') {
      throw new HttpsError('permission-denied', 'Only student passwords can be reset here.');
    }

    try {
      await auth.updateUser(targetUid, { password });
      // Invalidate sessions on other devices so the new credential takes effect.
      await auth.revokeRefreshTokens(targetUid);
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/user-not-found') {
        throw new HttpsError('not-found', 'Student account not found.');
      }
      logger.error('Failed to reset student password.', {
        adminUid: caller.uid,
        studentUid: targetUid,
        code,
      });
      throw new HttpsError('internal', 'Unable to update the student password.');
    }

    logger.info('Administrator reset a student password.', {
      adminUid: caller.uid,
      studentUid: targetUid,
    });

    return { ok: true, uid: targetUid };
  }
);
