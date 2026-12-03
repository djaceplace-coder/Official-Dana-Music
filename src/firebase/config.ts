import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  disableNetwork,
  doc,
  enableNetwork,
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
    // Force HTTP long-polling so preview iframes and restricted proxies never stall for 10s on WebChannel
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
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

let connectionPromise: Promise<boolean> | null = null;

// Connection check on app boot (non-fatal if offline or blocked)
export async function checkFirestoreConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    await disableNetwork(db).catch(() => {});
    return false;
  }

  if (connectionPromise) return connectionPromise;
  connectionPromise = (async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        getDocFromServer(doc(db, 'test', 'connection')),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('the client is offline')), 6000);
        }),
      ]);
      return true;
    } catch {
      // Stop Firestore's internal 10s WebChannel/retry stall timer if backend is unreachable
      await disableNetwork(db).catch(() => {});
      return false;
    } finally {
      if (timer) clearTimeout(timer);
    }
  })();
  return connectionPromise;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    connectionPromise = null;
    enableNetwork(db)
      .then(() => checkFirestoreConnection())
      .catch(() => {});
  });
}

checkFirestoreConnection();
