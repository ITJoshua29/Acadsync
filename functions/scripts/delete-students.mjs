/**
 * Deletes every student account, and only students. Admin accounts are never
 * touched. Use it from the functions folder:
 *
 *   cd functions
 *   node scripts/delete-students.mjs              # dry run, deletes nothing
 *   node scripts/delete-students.mjs --apply      # really deletes
 *
 * The script needs a Firebase service account key:
 *   1. Firebase Console > Project settings > Service accounts.
 *   2. Click "Generate new private key".
 *   3. Save the file as functions/serviceAccountKey.json (it is git-ignored).
 *   You can also point to another path with --key <path>.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const keyFlag = args.indexOf('--key');
const keyPath = resolve(keyFlag >= 0 ? args[keyFlag + 1] : 'serviceAccountKey.json');

if (!existsSync(keyPath)) {
  console.error(`Service account key not found: ${keyPath}`);
  console.error('See the comments at the top of this file for how to get one.');
  process.exit(1);
}

initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const auth = getAuth();
const db = getFirestore();

/** Deletes every document a query returns. */
async function deleteQuery(label, collection, field, value, tally) {
  const snap = await db.collection(collection).where(field, '==', value).get();
  if (!snap.size) return;
  if (!apply) {
    tally.push(`${label}: ${snap.size}`);
    return;
  }
  let deleted = 0;
  let batch = db.batch();
  for (const doc of snap.docs) {
    batch.delete(doc.ref);
    if (++deleted % 400 === 0) { await batch.commit(); batch = db.batch(); }
  }
  await batch.commit();
  tally.push(`${label}: ${snap.size} deleted`);
}

async function main() {
  const snap = await db.collection('users').where('role', '==', 'student').get();
  if (!snap.size) {
    console.log('No student accounts found. Nothing to do.');
    return;
  }

  console.log(`${snap.size} student account(s) found${apply ? '' : ' (dry run, nothing is deleted)'}:`);
  for (const doc of snap.docs) {
    const u = doc.data();
    console.log(`  - ${u.displayName || '(no name)'} | ID ${u.studentId || '—'} | ${u.email || '—'} | ${doc.id}`);
  }
  console.log('');

  let removedAuth = 0;
  let missingAuth = 0;

  for (const doc of snap.docs) {
    const uid = doc.id;
    const tally = [];

    // Related records owned by this student.
    await deleteQuery('tasks', 'tasks', 'studentId', uid, tally);
    await deleteQuery('notes', 'notes', 'studentId', uid, tally);
    await deleteQuery('calendar highlights', 'calendarHighlights', 'studentId', uid, tally);
    await deleteQuery('enrollments', 'enrollments', 'studentId', uid, tally);
    await deleteQuery('study posts', 'studyPosts', 'studentId', uid, tally);
    await deleteQuery('inbox items', 'inbox', 'recipientUid', uid, tally);
    await deleteQuery('student ID lookups', 'studentLookups', 'uid', uid, tally);
    await deleteQuery('announcement comments', 'announcementComments', 'authorId', uid, tally);
    await deleteQuery('admin notifications', 'adminNotifications', 'studentId', uid, tally);

    if (apply) {
      // Also removes the notifications subcollection under users/{uid}.
      await db.recursiveDelete(db.doc(`users/${uid}`));
      try {
        await auth.deleteUser(uid);
        removedAuth++;
      } catch (error) {
        if (error?.code === 'auth/user-not-found') missingAuth++;
        else throw error;
      }
    }

    const details = tally.length ? ` [${tally.join(', ')}]` : '';
    console.log(`${apply ? 'Deleted' : 'Would delete'} ${uid}${details}`);
  }

  console.log('');
  if (apply) {
    console.log(`Done. ${snap.size} student profile(s) removed, ${removedAuth} Auth user(s) removed.` +
      (missingAuth ? ` ${missingAuth} had no Auth user.` : ''));
  } else {
    console.log('Dry run only. Run again with --apply to delete these accounts.');
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
