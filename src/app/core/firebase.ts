import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFunctions } from 'firebase/functions';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { environment } from '../../environments/environment';

const app = getApps().length ? getApps()[0] : initializeApp(environment.firebase);

export const firebaseApp = app;
export const auth = getAuth(app);
export const functions = getFunctions(app, 'us-central1');

/**
 * Availability: keep a persistent on-disk Firestore cache so the workspace
 * still opens and queued writes replay after a dropped connection. The
 * try/catch falls back to the default instance during Angular hot-reload,
 * where Firestore may already be initialized for this app.
 */
function createFirestore() {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    return getFirestore(app);
  }
}

export const db = createFirestore();
export const storage = getStorage(app);
