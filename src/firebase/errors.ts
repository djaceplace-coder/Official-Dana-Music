import { auth } from './config';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface FirebaseDiagnosticEvent {
  id: string;
  timestamp: string;
  source: 'auth' | 'firestore' | 'connection';
  operationType?: OperationType;
  path?: string | null;
  code?: string;
  message: string;
}

type DiagnosticListener = (event: FirebaseDiagnosticEvent) => void;
const listeners = new Set<DiagnosticListener>();
let lastDiagnostic: FirebaseDiagnosticEvent | null = null;

export function subscribeFirebaseDiagnostics(listener: DiagnosticListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLastFirebaseDiagnostic(): FirebaseDiagnosticEvent | null {
  return lastDiagnostic;
}

export function emitFirebaseDiagnostic(
  event: Omit<FirebaseDiagnosticEvent, 'id' | 'timestamp'>
): FirebaseDiagnosticEvent {
  const fullEvent: FirebaseDiagnosticEvent = {
    id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...event,
  };
  lastDiagnostic = fullEvent;
  listeners.forEach((fn) => {
    try {
      fn(fullEvent);
    } catch {
      // Ignore listener errors
    }
  });
  return fullEvent;
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const currentUser = auth.currentUser;
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
}

export function formatFirebaseErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  const rawMessage = error instanceof Error ? error.message : String(error || '');
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email address or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/requires-recent-login':
      return 'For your security, please enter your current password or sign in again before changing your password.';
    case 'auth/operation-not-allowed':
      return 'Email & Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password).';
    case 'auth/unauthorized-domain':
      return `This domain (${host}) is not listed in Firebase Authentication → Settings → Authorized domains. Add "${host}" in Firebase Console to enable login and signup here.`;
    case 'auth/network-request-failed':
      return 'Network error reaching Firebase Authentication. Check your connection and try again.';
    case 'permission-denied':
      return 'Missing or insufficient Firestore permissions for this action. Make sure you are signed in with the right account role.';
    default:
      if (rawMessage.toLowerCase().includes('quota exceeded')) {
        return 'Firestore daily free-tier quota exceeded. Quota resets tomorrow, or upgrade the Firebase plan.';
      }
      if (rawMessage.toLowerCase().includes('client is offline')) {
        return 'Firestore appears offline or unreachable. Check your internet connection and Firebase configuration.';
      }
      return rawMessage || 'A Firebase request failed. Please try again.';
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error: ', serialized);
  emitFirebaseDiagnostic({
    source: 'firestore',
    operationType,
    path,
    code: (error as { code?: string })?.code,
    message: formatFirebaseErrorMessage(error),
  });
  throw new Error(serialized);
}

export function reportNonFatalFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error: ', serialized);
  emitFirebaseDiagnostic({
    source: 'firestore',
    operationType,
    path,
    code: (error as { code?: string })?.code,
    message: formatFirebaseErrorMessage(error),
  });
  return errInfo;
}
