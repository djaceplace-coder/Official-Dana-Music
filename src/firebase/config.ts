import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

let connectionPromise: Promise<boolean> | null = null;

// Connection check on app boot (non-fatal if offline or throttled)
export async function checkFirestoreConnection(): Promise<boolean> {
  if (connectionPromise) return connectionPromise;
  connectionPromise = (async () => {
    try {
      await Promise.race([
        getDocFromServer(doc(db, 'test', 'connection')),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('the client is offline')), 6000)
        ),
      ]);
      return true;
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.warn('Firebase connection check:', error.message);
      }
      return false;
    }
  })();
  return connectionPromise;
}

checkFirestoreConnection();

