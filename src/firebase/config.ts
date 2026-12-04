import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

function createFirestoreClient(): Firestore {
  try {
    // Auto-detect long polling when needed while using fast streaming/fetch by default
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreClient();
export const auth = getAuth(app);
export const storage = getStorage(app);

export { firebaseConfig };

export function isOwnerAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === 'adereraadenike@gmail.com';
}

export async function withSecondaryAuth<T>(
  fn: (secondaryAuth: Auth, secondaryDb: Firestore) => Promise<T>
): Promise<T> {
  const appName = `dana-admin-helper-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const secondaryApp: FirebaseApp = initializeApp(firebaseConfig, appName);
  const secondaryAuth = getAuth(secondaryApp);
  const secondaryDb = getFirestore(secondaryApp, firebaseConfig.firestoreDatabaseId);
  try {
    return await fn(secondaryAuth, secondaryDb);
  } finally {
    await deleteApp(secondaryApp).catch(() => {});
  }
}

let connectionPromise: Promise<boolean> | null = null;

function hasValidFirebaseConfig(): boolean {
  return Boolean(
    firebaseConfig.projectId &&
      firebaseConfig.projectId !== 'remixed-project-id' &&
      firebaseConfig.apiKey &&
      firebaseConfig.firestoreDatabaseId
  );
}

async function probeFirestoreRestReachable(): Promise<boolean> {
  if (!hasValidFirebaseConfig() || typeof fetch !== 'function') return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseConfig.projectId
      )}/databases/${encodeURIComponent(
        firebaseConfig.firestoreDatabaseId
      )}/documents/test/connection?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    // 200 (found), 403 (rules deny), or 404 (not found) all confirm valid config & reachability
    return res.status === 200 || res.status === 403 || res.status === 404;
  } catch {
    return false;
  }
}

// Connection check on app boot (non-fatal; avoids false offline alarms on slow cold loads)
export async function testConnection(): Promise<boolean> {
  if (!hasValidFirebaseConfig()) {
    console.error('Please check your Firebase configuration.');
    return false;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message.toLowerCase() : '';
      if (msg.includes('permission') || msg.includes('missing or insufficient')) {
        return true;
      }

      if (msg.includes('the client is offline')) {
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }
        const restReachable = await probeFirestoreRestReachable();
        if (restReachable) {
          return true;
        }
        console.error('Please check your Firebase configuration.');
        return false;
      }

      return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    }
  }

  return false;
}

export async function checkFirestoreConnection(): Promise<boolean> {
  if (connectionPromise) return connectionPromise;
  connectionPromise = testConnection();
  const ok = await connectionPromise;
  if (!ok) {
    connectionPromise = null;
  }
  return ok;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    connectionPromise = null;
    checkFirestoreConnection().catch(() => {});
  });
}
