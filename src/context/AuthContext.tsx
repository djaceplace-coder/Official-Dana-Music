import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updatePassword,
  updateProfile,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  isOwnerAdminEmail,
} from '../firebase/config';
import {
  FirebaseDiagnosticEvent,
  OperationType,
  emitFirebaseDiagnostic,
  formatFirebaseErrorMessage,
  reportNonFatalFirestoreError,
  subscribeFirebaseDiagnostics,
} from '../firebase/errors';
import { Member, UserRole } from '../types/database';

export type ThemeAtmosphere = 'adaptive' | 'vinyl' | 'biel' | 'montreux';

const FAN_LOCAL_TOKEN_KEY = 'dana_member_token';
const FAN_SESSION_TOKEN_KEY = 'dana_member_session_token';
const LOCAL_ADMIN_VAULT_KEY = 'dana_admin_vault_v2';

const ADMIN_ROLE_SET = new Set<UserRole>([
  'super_admin',
  'content_admin',
  'tour_admin',
  'fan_support',
  'partnerships',
]);

export function isAdminRoleValue(role?: string | null): boolean {
  return Boolean(role && ADMIN_ROLE_SET.has(role as UserRole));
}

interface AuthContextType {
  currentUser: {
    uid: string;
    email: string | null;
    displayName?: string | null;
    emailVerified?: boolean;
    providerIds?: string[];
  } | null;
  memberProfile: Member | null;
  role: UserRole;
  isAdmin: boolean;
  isFirestoreAdmin: boolean;
  adminAccessDenied: boolean;
  adminToken: string | null;
  fanToken: string | null;
  adminLockEnabled: boolean;
  adminHasPassword: boolean;
  adminHasRecoveryWord: boolean;
  adminLockLoaded: boolean;
  adminPasscodeUpdatedAt: string | null;
  isLoading: boolean;
  is18PlusConfirmed: boolean;
  rememberedEmail: string;
  lastFirebaseError: FirebaseDiagnosticEvent | null;
  clearLastFirebaseError: () => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  atmosphere: ThemeAtmosphere;
  setAtmosphere: (mode: ThemeAtmosphere) => void;
  fxEnabled: boolean;
  toggleFxEnabled: () => void;
  confirm18Plus: () => Promise<void>;
  selectedCityId: string | null;
  setSelectedCityId: (cityId: string | null) => void;
  cookieConsent: 'all' | 'essential' | null;
  setCookieConsent: (consent: 'all' | 'essential') => void;
  signIn: (email: string, pass: string, rememberMe?: boolean) => Promise<void>;
  signUp: (
    email: string,
    pass: string,
    name: string,
    cityId?: string,
    segments?: string[],
    rememberMe?: boolean
  ) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  changeUserPassword: (newPassword: string, currentPassword?: string) => Promise<void>;
  signOut: () => Promise<void>;
  syncFirestoreWithOneClick: () => Promise<{
    email: string | null;
    uid: string;
    verified: boolean;
  }>;
  ensureServerAdminSession: () => Promise<string | null>;
  openAdminIfUnlocked: () => Promise<boolean>;
  unlockAdminWithPassword: (password: string) => Promise<void>;
  recoverAdminWithWord: (
    recoveryWord: string,
    action: 'reset_password' | 'disable_lock',
    newPassword?: string,
    confirmPassword?: string,
    newRecoveryWord?: string
  ) => Promise<void>;
  setAdminPasswordLock: (
    password: string,
    confirmPassword: string,
    recoveryWord: string
  ) => Promise<void>;
  updateAdminRecoveryPhrase: (recoveryWord: string) => Promise<void>;
  toggleAdminLock: (enable: boolean) => Promise<void>;
  clearAdminPasswordLock: () => Promise<void>;
  lockAdminConsole: () => Promise<void>;
  updateMemberProfile: (updates: Partial<Member>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const VALID_ATMOSPHERES = new Set<ThemeAtmosphere>(['adaptive', 'vinyl', 'biel', 'montreux']);

async function apiFetchWithRetry(
  url: string,
  init: RequestInit = {},
  retries = 1
): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        credentials: 'include',
        ...init,
      });
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Connection to server failed.');
}

export class PreviewCookieBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PreviewCookieBlockedError';
  }
}

function isJsonResponse(res: Response): boolean {
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  return ct.includes('application/json');
}

async function parseApiJson<T>(res: Response): Promise<T> {
  if (
    res.type === 'opaqueredirect' ||
    res.url.includes('__cookie_check') ||
    !isJsonResponse(res)
  ) {
    const bodyText = await res.text().catch(() => '');
    if (
      res.url.includes('__cookie_check') ||
      bodyText.includes('__cookie_check') ||
      bodyText.includes('_aistudio-iframe') ||
      bodyText.includes('Cookie check')
    ) {
      throw new PreviewCookieBlockedError(
        'Preview session cookie was interrupted or blocked by browser privacy settings. Click "Refresh Preview Session" or open the app in a new tab, then try again.'
      );
    }
    throw new Error(
      `Server returned an unexpected response (${res.status || 'network'}).`
    );
  }

  return (await res.json().catch(() => ({}))) as T;
}

interface LocalAdminVault {
  enabled: boolean;
  passwordSalt?: string;
  passwordHash?: string;
  recoverySalt?: string;
  recoveryHash?: string;
  updatedAt: string | null;
}

function loadLocalAdminVault(): LocalAdminVault {
  try {
    const raw = localStorage.getItem(LOCAL_ADMIN_VAULT_KEY);
    if (!raw) return { enabled: false, updatedAt: null };
    const parsed = JSON.parse(raw) as Partial<LocalAdminVault>;
    const hasPassword = Boolean(parsed.passwordSalt && parsed.passwordHash);
    return {
      enabled: Boolean(parsed.enabled) && hasPassword,
      ...(hasPassword ? { passwordSalt: parsed.passwordSalt, passwordHash: parsed.passwordHash } : {}),
      ...(parsed.recoverySalt && parsed.recoveryHash
        ? { recoverySalt: parsed.recoverySalt, recoveryHash: parsed.recoveryHash }
        : {}),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return { enabled: false, updatedAt: null };
  }
}

function saveLocalAdminVault(vault: LocalAdminVault): void {
  try {
    localStorage.setItem(LOCAL_ADMIN_VAULT_KEY, JSON.stringify(vault));
  } catch {
    // Ignore storage quota errors
  }
}

function randomSaltHex(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashLocalSecret(secret: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${secret}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqualHex(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function storeFanToken(token: string | null, rememberMe: boolean) {
  localStorage.removeItem(FAN_LOCAL_TOKEN_KEY);
  sessionStorage.removeItem(FAN_SESSION_TOKEN_KEY);
  if (!token) return;
  if (rememberMe) {
    localStorage.setItem(FAN_LOCAL_TOKEN_KEY, token);
  } else {
    sessionStorage.setItem(FAN_SESSION_TOKEN_KEY, token);
  }
}

function loadStoredFanToken(): string | null {
  return (
    localStorage.getItem(FAN_LOCAL_TOKEN_KEY) ||
    sessionStorage.getItem(FAN_SESSION_TOKEN_KEY) ||
    null
  );
}

async function syncMemberToServerBestEffort(member: {
  uid: string;
  email: string;
  displayName?: string;
  cityId?: string;
  segments?: string[];
  confirmed18Plus?: boolean;
  event?: 'signup' | 'signin' | 'update';
}): Promise<boolean> {
  if (!member.uid || !member.email) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch('/api/auth/sync-member', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(member),
      keepalive: true,
      signal: controller.signal,
    });
    return res.ok && isJsonResponse(res);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [serverUser, setServerUser] = useState<{
    uid: string;
    email: string | null;
    displayName?: string | null;
  } | null>(null);
  const [fanToken, setFanToken] = useState<string | null>(null);
  const [memberProfile, setMemberProfile] = useState<Member | null>(null);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [role, setRole] = useState<UserRole>('member');
  const [isLoading, setIsLoading] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [atmosphere, setAtmosphereState] = useState<ThemeAtmosphere>('adaptive');
  const [fxEnabled, setFxEnabled] = useState<boolean>(true);
  const [is18PlusConfirmed, setIs18PlusConfirmed] = useState(false);
  const [selectedCityId, setSelectedCityIdState] = useState<string | null>(null);
  const [cookieConsent, setCookieConsentState] = useState<'all' | 'essential' | null>(null);
  const [rememberedEmail, setRememberedEmail] = useState<string>('');
  const [lastFirebaseError, setLastFirebaseError] = useState<FirebaseDiagnosticEvent | null>(null);

  // Admin session & optional password lock state
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [localAdminUnlocked, setLocalAdminUnlocked] = useState(false);
  const [adminLockEnabled, setAdminLockEnabled] = useState(false);
  const [adminHasPassword, setAdminHasPassword] = useState(false);
  const [adminHasRecoveryWord, setAdminHasRecoveryWord] = useState(false);
  const [adminLockLoaded, setAdminLockLoaded] = useState(false);
  const [adminPasscodeUpdatedAt, setAdminPasscodeUpdatedAt] = useState<string | null>(null);

  const [authRefreshTick, setAuthRefreshTick] = useState(0);
  const signingUpRef = useRef(false);
  const serverAdminApiAvailableRef = useRef<boolean | null>(null);
  const profileEnsureInFlightRef = useRef<Map<string, Promise<Member | null>>>(new Map());

  useEffect(() => {
    return subscribeFirebaseDiagnostics((evt) => {
      setLastFirebaseError(evt);
    });
  }, []);

  const clearLastFirebaseError = () => setLastFirebaseError(null);

  const refreshAdminLockStatus = async () => {
    try {
      const res = await apiFetchWithRetry('/api/admin/lock-status', {}, 0);
      if (res.ok && isJsonResponse(res)) {
        const data = (await res.json()) as {
          enabled?: boolean;
          hasPassword?: boolean;
          hasRecoveryWord?: boolean;
          updatedAt?: string | null;
        };
        serverAdminApiAvailableRef.current = true;
        const enabled = Boolean(data.enabled);
        const hasPassword = Boolean(data.hasPassword);
        const hasRecoveryWord = Boolean(data.hasRecoveryWord);
        setAdminLockEnabled(enabled);
        setAdminHasPassword(hasPassword);
        setAdminHasRecoveryWord(hasRecoveryWord);
        setAdminPasscodeUpdatedAt(data.updatedAt || null);
        setAdminLockLoaded(true);
        return { enabled, hasPassword, hasRecoveryWord, serverAvailable: true };
      }
    } catch {
      // Static host (Vercel) — fall through cleanly
    }

    serverAdminApiAvailableRef.current = false;
    const local = loadLocalAdminVault();
    const hasPassword = Boolean(local.passwordHash);
    const hasRecoveryWord = Boolean(local.recoveryHash);
    setAdminLockEnabled(local.enabled);
    setAdminHasPassword(hasPassword);
    setAdminHasRecoveryWord(hasRecoveryWord);
    setAdminPasscodeUpdatedAt(local.updatedAt);
    setAdminLockLoaded(true);
    return {
      enabled: local.enabled,
      hasPassword,
      hasRecoveryWord,
      serverAvailable: false,
    };
  };

  useEffect(() => {
    const savedTheme = (localStorage.getItem('dana_theme') as 'dark' | 'light') || 'dark';
    setTheme(savedTheme);
    if (savedTheme === 'light') {
      document.documentElement.classList.add('light-theme');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.remove('light-theme');
      document.documentElement.classList.add('dark');
    }

    const savedAtmo = localStorage.getItem('dana_atmosphere') as ThemeAtmosphere | null;
    if (savedAtmo && VALID_ATMOSPHERES.has(savedAtmo)) {
      setAtmosphereState(savedAtmo);
    }

    const savedFx = localStorage.getItem('dana_fx_enabled');
    if (savedFx === 'false') {
      setFxEnabled(false);
      document.documentElement.classList.add('fx-reduced');
    }

    if (localStorage.getItem('dana_confirmed_18_plus') === 'true') {
      setIs18PlusConfirmed(true);
    }

    const savedCity = localStorage.getItem('dana_selected_city');
    if (savedCity) {
      setSelectedCityIdState(savedCity);
    }

    const savedConsent = localStorage.getItem('dana_cookie_consent') as 'all' | 'essential' | null;
    if (savedConsent) {
      setCookieConsentState(savedConsent);
    }

    const savedEmail = localStorage.getItem('dana_remembered_email') || '';
    if (savedEmail) {
      setRememberedEmail(savedEmail);
    }

    // Restore server-backed Diary Club session if running with Express server
    const existingFanToken = loadStoredFanToken();
    if (existingFanToken) {
      apiFetchWithRetry('/api/auth/session', {
        headers: { Authorization: `Bearer ${existingFanToken}` },
      }, 0)
        .then(async (res) => {
          if (!res.ok || !isJsonResponse(res)) throw new Error('expired');
          const data = (await res.json()) as { authenticated?: boolean; member?: Member };
          if (data.authenticated && data.member) {
            setFanToken(existingFanToken);
            setServerUser({
              uid: data.member.uid,
              email: data.member.email || null,
              displayName: data.member.displayName,
            });
            setMemberProfile(data.member);
            if (data.member.role) setRole(data.member.role);
            if (data.member.confirmed18Plus) setIs18PlusConfirmed(true);
            if (data.member.cityId) setSelectedCityIdState(data.member.cityId);
          } else {
            storeFanToken(null, false);
          }
        })
        .catch(() => {
          storeFanToken(null, false);
        });
    }

    refreshAdminLockStatus().catch(() => {});
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('dana_theme', newTheme);
    if (newTheme === 'light') {
      document.documentElement.classList.add('light-theme');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.remove('light-theme');
      document.documentElement.classList.add('dark');
    }
  };

  const setAtmosphere = (mode: ThemeAtmosphere) => {
    setAtmosphereState(mode);
    localStorage.setItem('dana_atmosphere', mode);
  };

  const toggleFxEnabled = () => {
    setFxEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('dana_fx_enabled', String(next));
      if (!next) {
        document.documentElement.classList.add('fx-reduced');
      } else {
        document.documentElement.classList.remove('fx-reduced');
      }
      return next;
    });
  };

  const setSelectedCityId = (cityId: string | null) => {
    setSelectedCityIdState(cityId);
    if (cityId) {
      localStorage.setItem('dana_selected_city', cityId);
    } else {
      localStorage.removeItem('dana_selected_city');
    }
  };

  const setCookieConsent = (consent: 'all' | 'essential') => {
    setCookieConsentState(consent);
    localStorage.setItem('dana_cookie_consent', consent);
  };

  const confirm18Plus = async () => {
    setIs18PlusConfirmed(true);
    localStorage.setItem('dana_confirmed_18_plus', 'true');
    localStorage.setItem('dana_confirmed_18_plus_at', new Date().toISOString());

    if (firebaseUser?.uid) {
      try {
        await updateDoc(doc(db, 'members', firebaseUser.uid), {
          confirmed18Plus: true,
          confirmed18PlusAt: new Date().toISOString(),
        });
      } catch (e) {
        reportNonFatalFirestoreError(e, OperationType.UPDATE, `members/${firebaseUser.uid}`);
      }
    } else if (fanToken) {
      apiFetchWithRetry('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${fanToken}`,
        },
        body: JSON.stringify({ confirmed18Plus: true }),
      }).catch(() => {});
    }
  };

  const ensureFirestoreMemberProfile = async (
    user: User,
    overrides?: {
      displayName?: string;
      cityId?: string;
      segments?: string[];
      event?: 'signup' | 'signin';
      throwOnError?: boolean;
    }
  ): Promise<Member | null> => {
    const existingInFlight = profileEnsureInFlightRef.current.get(user.uid);
    if (existingInFlight && !overrides?.throwOnError) {
      return existingInFlight;
    }

    const run = async (): Promise<Member | null> => {
      const cleanEmail = (user.email || '').trim().toLowerCase().slice(0, 150);
      const safeAuditEmail = (
        cleanEmail.length >= 3 ? cleanEmail : `${user.uid.slice(0, 12)}@member.local`
      ).slice(0, 150);
      const isVerifiedOwner = isOwnerAdminEmail(cleanEmail) && Boolean(user.emailVerified);
      const docRef = doc(db, 'members', user.uid);
      const now = new Date().toISOString();

      try {
        const snap = await getDoc(docRef);
        if (!snap.exists()) {
          const confirmed = localStorage.getItem('dana_confirmed_18_plus') === 'true';
          const rawCity = overrides?.cityId || localStorage.getItem('dana_selected_city') || '';
          const chosenCity = rawCity.trim().slice(0, 100) || undefined;
          const rawDisplayName = (
            overrides?.displayName ||
            user.displayName ||
            cleanEmail.split('@')[0] ||
            'Diary Club Member'
          ).trim();
          const safeDisplayName = rawDisplayName.slice(0, 100) || 'Diary Club Member';
          const safeSegments =
            overrides?.segments && overrides.segments.length > 0
              ? overrides.segments
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 10)
              : ['diary_club'];
          const finalSegments = safeSegments.length > 0 ? safeSegments : ['diary_club'];

          const newProfile: Member = {
            uid: user.uid,
            email: cleanEmail,
            displayName: safeDisplayName,
            role: isVerifiedOwner ? 'super_admin' : 'member',
            ...(chosenCity ? { cityId: chosenCity } : {}),
            segments: finalSegments,
            confirmed18Plus: confirmed,
            ...(confirmed ? { confirmed18PlusAt: now } : {}),
            language: 'en',
            notificationPrefs: {
              shows: true,
              presales: true,
              music: true,
              offers: false,
              messages: true,
            },
            status: 'active',
            lastLoginAt: now,
            createdAt: now,
          };

          try {
            await setDoc(docRef, newProfile);
          } catch (writeErr) {
            const msg = writeErr instanceof Error ? writeErr.message.toLowerCase() : '';
            if (msg.includes('offline') || msg.includes('unavailable')) {
              await new Promise((r) => setTimeout(r, 350));
              await setDoc(docRef, newProfile);
            } else {
              throw writeErr;
            }
          }

          try {
            await setDoc(doc(db, 'audit_log', `signup_${user.uid}`), {
              actorUid: user.uid,
              actorEmail: safeAuditEmail,
              actorRole: 'member',
              action: 'MEMBER_SIGNUP',
              targetCollection: 'members',
              targetId: user.uid,
              details: {
                email: safeAuditEmail,
                displayName: safeDisplayName,
                ...(chosenCity ? { cityId: chosenCity } : {}),
                source: 'firebase_signup',
              },
              timestamp: now,
            });
          } catch (auditErr) {
            reportNonFatalFirestoreError(
              auditErr,
              OperationType.CREATE,
              `audit_log/signup_${user.uid}`
            );
          }

          if (isVerifiedOwner) {
            await setDoc(
              doc(db, 'admins', user.uid),
              {
                email: cleanEmail,
                role: 'super_admin',
                grantedAt: now,
              },
              { merge: true }
            ).catch(() => {});
          }

          await syncMemberToServerBestEffort({
            uid: user.uid,
            email: safeAuditEmail,
            displayName: safeDisplayName,
            cityId: chosenCity,
            segments: finalSegments,
            confirmed18Plus: confirmed,
            event: 'signup',
          });

          setMemberProfile(newProfile);
          setRole(newProfile.role || 'member');
          return newProfile;
        }

        const existingData = snap.data() as Member;
        if (existingData.status && existingData.status !== 'active') {
          throw new Error('This Diary Club account has been suspended.');
        }

        if (isVerifiedOwner && existingData.role !== 'super_admin') {
          await updateDoc(docRef, { role: 'super_admin', lastLoginAt: now }).catch(() => {});
          await setDoc(
            doc(db, 'admins', user.uid),
            { email: cleanEmail, role: 'super_admin', grantedAt: now },
            { merge: true }
          ).catch(() => {});
        } else {
          await updateDoc(docRef, { lastLoginAt: now }).catch((e) => {
            reportNonFatalFirestoreError(e, OperationType.UPDATE, `members/${user.uid}`);
          });
        }

        const mergedMember: Member = {
          ...existingData,
          role: isVerifiedOwner ? 'super_admin' : existingData.role || 'member',
          lastLoginAt: now,
        };
        setMemberProfile(mergedMember);
        setRole(mergedMember.role || 'member');

        await syncMemberToServerBestEffort({
          uid: user.uid,
          email: cleanEmail || existingData.email || '',
          displayName: existingData.displayName || user.displayName || undefined,
          cityId: existingData.cityId,
          segments: existingData.segments,
          confirmed18Plus: existingData.confirmed18Plus,
          event: overrides?.event,
        });

        return mergedMember;
      } catch (err) {
        if (err instanceof Error && err.message.includes('suspended')) {
          throw err;
        }
        reportNonFatalFirestoreError(err, OperationType.WRITE, `members/${user.uid}`);
        if (overrides?.throwOnError) {
          throw new Error(formatFirebaseErrorMessage(err));
        }
        return null;
      }
    };

    const promise = run().finally(() => {
      if (profileEnsureInFlightRef.current.get(user.uid) === promise) {
        profileEnsureInFlightRef.current.delete(user.uid);
      }
    });
    profileEnsureInFlightRef.current.set(user.uid, promise);
    return promise;
  };

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && !signingUpRef.current) {
        try {
          await ensureFirestoreMemberProfile(user);
        } catch {
          // If suspended, sign out
          await fbSignOut(auth).catch(() => {});
        }
      } else if (!user) {
        setHasAdminDoc(false);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Listen in real time to /members/{uid} and /admins/{uid} when Firebase Auth is signed in
  useEffect(() => {
    if (!firebaseUser?.uid) {
      setHasAdminDoc(false);
      if (!serverUser) {
        setMemberProfile(null);
        setRole(adminToken || localAdminUnlocked ? 'super_admin' : 'member');
      }
      return;
    }

    const memberRef = doc(db, 'members', firebaseUser.uid);
    const unsubMember = onSnapshot(
      memberRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Member;
          setMemberProfile(data);
          if (data.confirmed18Plus) {
            setIs18PlusConfirmed(true);
          }
          if (data.cityId && !localStorage.getItem('dana_selected_city')) {
            setSelectedCityIdState(data.cityId);
          }
          setRole(data.role || 'member');
        }
      },
      (err) => {
        reportNonFatalFirestoreError(
          err,
          OperationType.GET,
          `members/${firebaseUser.uid}`
        );
      }
    );

    const adminRef = doc(db, 'admins', firebaseUser.uid);
    const unsubAdmin = onSnapshot(
      adminRef,
      (snap) => {
        setHasAdminDoc(snap.exists());
      },
      () => {
        setHasAdminDoc(false);
      }
    );

    return () => {
      unsubMember();
      unsubAdmin();
    };
  }, [firebaseUser?.uid, serverUser, adminToken, localAdminUnlocked]);

  const signInWithServer = async (cleanEmail: string, pass: string, rememberMe: boolean) => {
    const res = await apiFetchWithRetry(
      '/api/auth/signin',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password: pass, rememberMe }),
      },
      0
    );
    const data = await parseApiJson<{
      authenticated?: boolean;
      token?: string;
      member?: Member;
      error?: string;
    }>(res);
    if (!res.ok || !data.authenticated || !data.token || !data.member) {
      throw new Error(
        data.error ||
          'Incorrect email address or password. Please check your credentials and try again.'
      );
    }

    storeFanToken(data.token, rememberMe);
    setFanToken(data.token);
    setServerUser({
      uid: data.member.uid,
      email: data.member.email || cleanEmail,
      displayName: data.member.displayName,
    });
    setMemberProfile(data.member);
    setRole(data.member.role || 'member');
    if (data.member.cityId) {
      setSelectedCityId(data.member.cityId);
    }
  };

  const signUpWithServer = async (
    cleanEmail: string,
    pass: string,
    cleanName: string,
    cityId: string | undefined,
    segments: string[],
    rememberMe: boolean
  ) => {
    const res = await apiFetchWithRetry(
      '/api/auth/signup',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: pass,
          displayName: cleanName || cleanEmail.split('@')[0] || 'Diary Club Member',
          cityId,
          segments,
          rememberMe,
          confirmed18Plus: is18PlusConfirmed,
        }),
      },
      0
    );
    const data = await parseApiJson<{
      authenticated?: boolean;
      token?: string;
      member?: Member;
      error?: string;
    }>(res);
    if (!res.ok || !data.authenticated || !data.token || !data.member) {
      throw new Error(data.error || 'Could not create your account. Please try again.');
    }

    storeFanToken(data.token, rememberMe);
    setFanToken(data.token);
    setServerUser({
      uid: data.member.uid,
      email: data.member.email || cleanEmail,
      displayName: data.member.displayName,
    });
    setMemberProfile(data.member);
    setRole(data.member.role || 'member');
    if (cityId) {
      setSelectedCityId(cityId);
    }
  };

  const saveRememberedEmail = (cleanEmail: string, rememberMe: boolean) => {
    if (rememberMe && cleanEmail) {
      localStorage.setItem('dana_remembered_email', cleanEmail);
      setRememberedEmail(cleanEmail);
    } else if (!rememberMe) {
      localStorage.removeItem('dana_remembered_email');
      setRememberedEmail('');
    }
  };

  const signIn = async (email: string, pass: string, rememberMe = true) => {
    clearLastFirebaseError();
    const cleanEmail = email.trim().toLowerCase();
    // Standard member sign-in must not carry over any prior admin unlock state
    setAdminToken(null);
    setLocalAdminUnlocked(false);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, pass);
      await ensureFirestoreMemberProfile(cred.user, { event: 'signin' });
      saveRememberedEmail(cleanEmail, rememberMe);
      return;
    } catch (fbErr) {
      const code = (fbErr as { code?: string })?.code || '';
      if (
        code === 'auth/operation-not-allowed' ||
        code === 'auth/user-not-found' ||
        code === 'auth/invalid-credential'
      ) {
        try {
          const probe = await fetch('/api/health');
          if (probe.ok && isJsonResponse(probe)) {
            await signInWithServer(cleanEmail, pass, rememberMe);
            saveRememberedEmail(cleanEmail, rememberMe);
            return;
          }
        } catch {
          // Not running on Express (e.g. Vercel/GitHub static SPA)
        }
      }

      const message = formatFirebaseErrorMessage(fbErr);
      emitFirebaseDiagnostic({
        source: 'auth',
        code,
        message,
      });
      throw new Error(message);
    }
  };

  const signUp = async (
    email: string,
    pass: string,
    name: string,
    cityId?: string,
    segments: string[] = ['diary_club'],
    rememberMe = true
  ) => {
    clearLastFirebaseError();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    // Standard member signup must not carry over any prior admin unlock state
    setAdminToken(null);
    setLocalAdminUnlocked(false);
    signingUpRef.current = true;
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
      }
      await ensureFirestoreMemberProfile(cred.user, {
        displayName: cleanName || cleanEmail.split('@')[0] || 'Diary Club Member',
        cityId,
        segments,
        event: 'signup',
        throwOnError: true,
      });
      if (cityId) {
        setSelectedCityId(cityId);
      }
      saveRememberedEmail(cleanEmail, rememberMe);
      return;
    } catch (fbErr) {
      const code = (fbErr as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        try {
          const probe = await fetch('/api/health');
          if (probe.ok && isJsonResponse(probe)) {
            await signUpWithServer(cleanEmail, pass, cleanName, cityId, segments, rememberMe);
            saveRememberedEmail(cleanEmail, rememberMe);
            return;
          }
        } catch {
          // Static Vercel host
        }
      }

      const message = formatFirebaseErrorMessage(fbErr);
      emitFirebaseDiagnostic({
        source: 'auth',
        code,
        message,
      });
      throw new Error(message);
    } finally {
      signingUpRef.current = false;
    }
  };

  const syncFirestoreWithOneClick = async (): Promise<{
    email: string | null;
    uid: string;
    verified: boolean;
  }> => {
    clearLastFirebaseError();
    try {
      await setPersistence(auth, browserLocalPersistence);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account',
        login_hint: 'adereraadenike@gmail.com',
      });
      const cred = await signInWithPopup(auth, provider);
      const user = cred.user;
      const cleanEmail = (user.email || '').trim().toLowerCase();
      const isOwner = isOwnerAdminEmail(cleanEmail) && Boolean(user.emailVerified);

      let hasAdminRecord = false;
      if (isOwner) {
        await setDoc(
          doc(db, 'admins', user.uid),
          {
            email: cleanEmail,
            role: 'super_admin',
            grantedAt: new Date().toISOString(),
          },
          { merge: true }
        ).catch(() => {});
        hasAdminRecord = true;
      } else {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid)).catch(() => null);
        hasAdminRecord = Boolean(adminSnap?.exists());
      }

      if (!isOwner && !hasAdminRecord) {
        throw new Error(
          `Signed in as ${user.email || 'this Google account'}, which is not an authorized Owner/Staff Admin in Firestore Rules. Please choose adereraadenike@gmail.com.`
        );
      }

      setFirebaseUser(user);
      setHasAdminDoc(hasAdminRecord);
      setAuthRefreshTick((t) => t + 1);
      await ensureFirestoreMemberProfile(user, { event: 'signin' });

      return {
        email: user.email,
        uid: user.uid,
        verified: Boolean(user.emailVerified),
      };
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      let message = formatFirebaseErrorMessage(err);
      if (code === 'auth/popup-blocked') {
        message =
          'Browser blocked the one-click sync window. Allow popups for this site and click Sync again.';
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        message = 'One-click sync window was closed before completing.';
      } else if (code === 'auth/operation-not-allowed') {
        message =
          'Enable Google sign-in once in Firebase Console (Authentication -> Sign-in method -> Google) to use 1-click Cloud Sync.';
      }
      emitFirebaseDiagnostic({
        source: 'auth',
        code,
        message,
      });
      throw new Error(message);
    }
  };

  const ensureServerAdminSession = async (): Promise<string | null> => {
    if (adminToken) return adminToken;
    try {
      const status = await refreshAdminLockStatus();
      if (!status.serverAvailable || status.enabled) return null;
      const res = await apiFetchWithRetry('/api/admin/open-session', { method: 'POST' }, 0);
      if (res.ok && isJsonResponse(res)) {
        const data = (await res.json()) as {
          authenticated?: boolean;
          token?: string;
          passcodeUpdatedAt?: string | null;
        };
        if (data.authenticated && data.token) {
          setAdminToken(data.token);
          setLocalAdminUnlocked(true);
          setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || null);
          setRole('super_admin');
          return data.token;
        }
      }
    } catch {
      // Static Vercel host
    }
    return null;
  };

  const sendPasswordReset = async (email: string) => {
    clearLastFirebaseError();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      throw new Error('Please enter your email address first.');
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
    } catch (err) {
      const message = formatFirebaseErrorMessage(err);
      emitFirebaseDiagnostic({
        source: 'auth',
        code: (err as { code?: string })?.code,
        message,
      });
      throw new Error(message);
    }
  };

  const changeUserPassword = async (newPassword: string, currentPassword?: string) => {
    clearLastFirebaseError();
    if (newPassword.length < 6 || newPassword.length > 128) {
      throw new Error('New password must be between 6 and 128 characters.');
    }

    if (auth.currentUser) {
      try {
        if (currentPassword && auth.currentUser.email) {
          const cred = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
          await reauthenticateWithCredential(auth.currentUser, cred);
        }
        await updatePassword(auth.currentUser, newPassword);
        const now = new Date().toISOString();
        await updateDoc(doc(db, 'members', auth.currentUser.uid), {
          passwordUpdatedAt: now,
        }).catch(() => {});
        setMemberProfile((prev) => (prev ? { ...prev, passwordUpdatedAt: now } : null));
        return;
      } catch (err) {
        const message = formatFirebaseErrorMessage(err);
        emitFirebaseDiagnostic({
          source: 'auth',
          code: (err as { code?: string })?.code,
          message,
        });
        throw new Error(message);
      }
    }

    if (fanToken) {
      const res = await apiFetchWithRetry(
        '/api/auth/change-password',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${fanToken}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        },
        0
      );
      const data = await parseApiJson<{ updated?: boolean; error?: string }>(res);
      if (!res.ok || !data.updated) {
        throw new Error(data.error || 'Could not update password.');
      }
      return;
    }

    throw new Error('Please sign in first to update your password.');
  };

  // True when Firestore rules consider the signed-in user an Admin
  const activeEmailVerified = Boolean(auth.currentUser?.emailVerified ?? firebaseUser?.emailVerified);
  const isOwnerVerified = Boolean(
    firebaseUser?.email && isOwnerAdminEmail(firebaseUser.email) && activeEmailVerified
  );
  const isFirestoreAdmin = Boolean(firebaseUser && (isOwnerVerified || hasAdminDoc));
  const hasFirebaseAdminRole = Boolean(
    firebaseUser && (isFirestoreAdmin || isAdminRoleValue(memberProfile?.role))
  );

  // Regular fan account with explicit 'member' role is blocked from /admin when lock is OFF
  const adminAccessDenied = Boolean(
    (firebaseUser || serverUser) &&
      !hasFirebaseAdminRole &&
      !adminToken &&
      !localAdminUnlocked &&
      !adminLockEnabled &&
      memberProfile?.role === 'member'
  );

  const openAdminIfUnlocked = async (): Promise<boolean> => {
    const status = await refreshAdminLockStatus();
    if (status.enabled) {
      return false;
    }

    // Never auto-unlock admin for a signed-in standard fan account
    if ((firebaseUser || serverUser) && !hasFirebaseAdminRole) {
      return false;
    }

    if (status.serverAvailable) {
      try {
        const res = await apiFetchWithRetry('/api/admin/open-session', { method: 'POST' }, 0);
        if (res.ok && isJsonResponse(res)) {
          const data = (await res.json()) as {
            authenticated?: boolean;
            token?: string;
            passcodeUpdatedAt?: string | null;
          };
          if (data.authenticated && data.token) {
            setAdminToken(data.token);
            setLocalAdminUnlocked(true);
            setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || null);
            setRole('super_admin');
            return true;
          }
        }
        if (res.status === 403) {
          setAdminLockEnabled(true);
          return false;
        }
      } catch {
        // Fall through
      }
    }

    if (hasFirebaseAdminRole) {
      setLocalAdminUnlocked(true);
      return true;
    }

    // On static hosting when passcode lock is OFF, enter admin directly so passcode & recovery can be configured
    setLocalAdminUnlocked(true);
    setRole('super_admin');
    return true;
  };

  const unlockAdminWithPassword = async (password: string) => {
    const trimmed = password;
    if (trimmed.length < 4 || trimmed.length > 64) {
      throw new Error('Passcode must be between 4 and 64 characters.');
    }

    let serverHandled = false;
    try {
      const res = await apiFetchWithRetry(
        '/api/admin/verify-passcode',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: trimmed }),
        },
        0
      );

      if (res.status !== 404 && isJsonResponse(res)) {
        serverHandled = true;
        const data = (await res.json()) as {
          authenticated?: boolean;
          lockEnabled?: boolean;
          token?: string;
          passcodeUpdatedAt?: string | null;
          error?: string;
        };
        if (!res.ok || !data.authenticated || !data.token) {
          throw new Error(data.error || 'Incorrect admin passcode. Please check and try again.');
        }
        serverAdminApiAvailableRef.current = true;
        setAdminToken(data.token);
        setLocalAdminUnlocked(true);
        if (typeof data.lockEnabled === 'boolean') {
          setAdminLockEnabled(data.lockEnabled);
        }
        setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || null);
        setRole('super_admin');
        return;
      }
    } catch (err) {
      if (serverHandled) {
        throw err;
      }
    }

    const local = loadLocalAdminVault();
    if (!local.enabled || !local.passwordSalt || !local.passwordHash) {
      setLocalAdminUnlocked(true);
      setAdminLockEnabled(false);
      setRole('super_admin');
      return;
    }
    const candidateHash = await hashLocalSecret(trimmed, local.passwordSalt);
    if (!safeEqualHex(candidateHash, local.passwordHash)) {
      throw new Error(
        'Incorrect admin passcode. Please check and try again, or use your recovery phrase.'
      );
    }
    setLocalAdminUnlocked(true);
    setRole('super_admin');
  };

  const recoverAdminWithWord = async (
    recoveryWord: string,
    action: 'reset_password' | 'disable_lock',
    newPassword?: string,
    confirmPassword?: string,
    newRecoveryWord?: string
  ) => {
    const cleanWord = recoveryWord.trim().toLowerCase();
    if (cleanWord.length < 3) {
      throw new Error('Please enter your recovery phrase.');
    }
    if (action === 'reset_password') {
      if (!newPassword || newPassword.length < 4 || newPassword.length > 64) {
        throw new Error('New passcode must be between 4 and 64 characters.');
      }
      if (newPassword !== confirmPassword) {
        throw new Error('New passcode and confirmation do not match.');
      }
    }

    let serverHandled = false;
    try {
      const res = await apiFetchWithRetry(
        '/api/admin/recover-password',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recoveryWord,
            action,
            ...(newPassword ? { newPassword, confirmPassword } : {}),
            ...(newRecoveryWord ? { newRecoveryWord } : {}),
          }),
        },
        0
      );

      if (res.status !== 404 && isJsonResponse(res)) {
        serverHandled = true;
        const data = (await res.json()) as {
          recovered?: boolean;
          lockEnabled?: boolean;
          hasPassword?: boolean;
          hasRecoveryWord?: boolean;
          token?: string;
          passcodeUpdatedAt?: string | null;
          error?: string;
        };
        if (!res.ok || !data.recovered || !data.token) {
          throw new Error(
            data.error || 'Could not recover admin access with that recovery phrase.'
          );
        }
        setAdminToken(data.token);
        setLocalAdminUnlocked(true);
        setAdminLockEnabled(Boolean(data.lockEnabled));
        setAdminHasPassword(Boolean(data.hasPassword));
        setAdminHasRecoveryWord(Boolean(data.hasRecoveryWord));
        setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || new Date().toISOString());
        setRole('super_admin');
        return;
      }
    } catch (err) {
      if (serverHandled) {
        throw err;
      }
    }

    const local = loadLocalAdminVault();
    if (!local.enabled || !local.recoverySalt || !local.recoveryHash) {
      throw new Error('No recovery phrase is configured.');
    }
    const candidateRecHash = await hashLocalSecret(cleanWord, local.recoverySalt);
    if (!safeEqualHex(candidateRecHash, local.recoveryHash)) {
      throw new Error('Recovery phrase did not match. Check spelling and try again.');
    }
    const now = new Date().toISOString();
    if (action === 'disable_lock') {
      saveLocalAdminVault({ enabled: false, updatedAt: now });
      setAdminLockEnabled(false);
      setAdminHasPassword(false);
      setAdminHasRecoveryWord(false);
      setAdminPasscodeUpdatedAt(now);
      setLocalAdminUnlocked(true);
      setRole('super_admin');
      return;
    }
    const passwordSalt = randomSaltHex();
    const passwordHash = await hashLocalSecret(newPassword || '', passwordSalt);
    let recoverySalt = local.recoverySalt;
    let recoveryHash = local.recoveryHash;
    if (newRecoveryWord && newRecoveryWord.trim().length >= 3) {
      recoverySalt = randomSaltHex();
      recoveryHash = await hashLocalSecret(newRecoveryWord.trim().toLowerCase(), recoverySalt);
    }
    saveLocalAdminVault({
      enabled: true,
      passwordSalt,
      passwordHash,
      recoverySalt,
      recoveryHash,
      updatedAt: now,
    });
    setAdminLockEnabled(true);
    setAdminHasPassword(true);
    setAdminHasRecoveryWord(true);
    setAdminPasscodeUpdatedAt(now);
    setLocalAdminUnlocked(true);
    setRole('super_admin');
  };

  const applyLocalLockSettings = async (
    action: 'set' | 'enable' | 'disable' | 'clear' | 'update_recovery',
    password?: string,
    recoveryWord?: string
  ) => {
    const existing = loadLocalAdminVault();
    const now = new Date().toISOString();
    if (action === 'clear') {
      saveLocalAdminVault({ enabled: false, updatedAt: now });
      setAdminLockEnabled(false);
      setAdminHasPassword(false);
      setAdminHasRecoveryWord(false);
      setAdminPasscodeUpdatedAt(now);
      return;
    }
    if (action === 'disable') {
      saveLocalAdminVault({ ...existing, enabled: false, updatedAt: now });
      setAdminLockEnabled(false);
      setAdminHasPassword(Boolean(existing.passwordHash));
      setAdminHasRecoveryWord(Boolean(existing.recoveryHash));
      setAdminPasscodeUpdatedAt(now);
      return;
    }
    if (action === 'enable') {
      if (!existing.passwordHash || !existing.recoveryHash) {
        throw new Error('Please set an admin passcode and recovery phrase first before turning lock ON.');
      }
      saveLocalAdminVault({ ...existing, enabled: true, updatedAt: now });
      setAdminLockEnabled(true);
      setAdminHasPassword(true);
      setAdminHasRecoveryWord(true);
      setAdminPasscodeUpdatedAt(now);
      return;
    }
    if (action === 'update_recovery') {
      const normRec = (recoveryWord || '').trim().toLowerCase();
      if (normRec.length < 3) {
        throw new Error('Recovery phrase must be at least 3 characters.');
      }
      const recoverySalt = randomSaltHex();
      const recoveryHash = await hashLocalSecret(normRec, recoverySalt);
      saveLocalAdminVault({
        ...existing,
        recoverySalt,
        recoveryHash,
        updatedAt: now,
      });
      setAdminHasRecoveryWord(true);
      setAdminPasscodeUpdatedAt(now);
      return;
    }
    const passwordSalt = randomSaltHex();
    const passwordHash = await hashLocalSecret(password || '', passwordSalt);
    let recoverySalt = existing.recoverySalt;
    let recoveryHash = existing.recoveryHash;
    const normRec = (recoveryWord || '').trim().toLowerCase();
    if (normRec.length >= 3) {
      recoverySalt = randomSaltHex();
      recoveryHash = await hashLocalSecret(normRec, recoverySalt);
    }
    saveLocalAdminVault({
      enabled: true,
      passwordSalt,
      passwordHash,
      recoverySalt,
      recoveryHash,
      updatedAt: now,
    });
    setAdminLockEnabled(true);
    setAdminHasPassword(true);
    setAdminHasRecoveryWord(true);
    setAdminPasscodeUpdatedAt(now);
  };

  const setAdminPasswordLock = async (
    password: string,
    confirmPassword: string,
    recoveryWord: string
  ) => {
    if (password.length < 4 || password.length > 64) {
      throw new Error('Admin password must be between 4 and 64 characters.');
    }
    if (password !== confirmPassword) {
      throw new Error('Password and confirmation password do not match.');
    }
    const normRec = recoveryWord.trim();
    if (!adminHasRecoveryWord && normRec.length < 3) {
      throw new Error(
        'Please enter a recovery word (at least 3 characters) for password recovery.'
      );
    }
    if (normRec.length > 0 && normRec.length < 3) {
      throw new Error('Recovery word must be at least 3 characters.');
    }

    if (!adminToken) {
      await applyLocalLockSettings('set', password, recoveryWord);
      return;
    }

    const res = await apiFetchWithRetry(
      '/api/admin/lock-settings',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          action: 'set',
          password,
          confirmPassword,
          recoveryWord,
        }),
      },
      0
    );

    if (res.status === 404 || !isJsonResponse(res)) {
      await applyLocalLockSettings('set', password, recoveryWord);
      return;
    }

    const data = (await res.json()) as {
      updated?: boolean;
      lockEnabled?: boolean;
      hasPassword?: boolean;
      hasRecoveryWord?: boolean;
      token?: string;
      passcodeUpdatedAt?: string | null;
      error?: string;
    };
    if (!res.ok || !data.updated || !data.token) {
      throw new Error(data.error || 'Could not save admin password lock.');
    }
    setAdminToken(data.token);
    setAdminLockEnabled(Boolean(data.lockEnabled));
    setAdminHasPassword(Boolean(data.hasPassword));
    setAdminHasRecoveryWord(Boolean(data.hasRecoveryWord));
    setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || new Date().toISOString());
  };

  const updateAdminRecoveryPhrase = async (recoveryWord: string) => {
    const normRec = recoveryWord.trim();
    if (normRec.length < 3 || normRec.length > 128) {
      throw new Error('Recovery phrase must be between 3 and 128 characters.');
    }

    if (!adminToken) {
      await applyLocalLockSettings('update_recovery', undefined, normRec);
      return;
    }

    const res = await apiFetchWithRetry(
      '/api/admin/lock-settings',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          action: 'update_recovery',
          recoveryWord: normRec,
        }),
      },
      0
    );

    if (res.status === 404 || !isJsonResponse(res)) {
      await applyLocalLockSettings('update_recovery', undefined, normRec);
      return;
    }

    const data = (await res.json()) as {
      updated?: boolean;
      lockEnabled?: boolean;
      hasPassword?: boolean;
      hasRecoveryWord?: boolean;
      token?: string;
      passcodeUpdatedAt?: string | null;
      error?: string;
    };
    if (!res.ok || !data.updated || !data.token) {
      throw new Error(data.error || 'Could not update recovery phrase.');
    }
    setAdminToken(data.token);
    setAdminLockEnabled(Boolean(data.lockEnabled));
    setAdminHasPassword(Boolean(data.hasPassword));
    setAdminHasRecoveryWord(Boolean(data.hasRecoveryWord));
    setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || new Date().toISOString());
  };

  const toggleAdminLock = async (enable: boolean) => {
    const action = enable ? 'enable' : 'disable';
    if (!adminToken) {
      await applyLocalLockSettings(action);
      return;
    }

    const res = await apiFetchWithRetry(
      '/api/admin/lock-settings',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ action }),
      },
      0
    );

    if (res.status === 404 || !isJsonResponse(res)) {
      await applyLocalLockSettings(action);
      return;
    }

    const data = (await res.json()) as {
      updated?: boolean;
      lockEnabled?: boolean;
      hasPassword?: boolean;
      hasRecoveryWord?: boolean;
      token?: string;
      passcodeUpdatedAt?: string | null;
      error?: string;
    };
    if (!res.ok || !data.updated || !data.token) {
      throw new Error(data.error || 'Could not update admin lock state.');
    }
    setAdminToken(data.token);
    setAdminLockEnabled(Boolean(data.lockEnabled));
    setAdminHasPassword(Boolean(data.hasPassword));
    setAdminHasRecoveryWord(Boolean(data.hasRecoveryWord));
    setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || new Date().toISOString());
  };

  const clearAdminPasswordLock = async () => {
    if (!adminToken) {
      await applyLocalLockSettings('clear');
      return;
    }

    const res = await apiFetchWithRetry(
      '/api/admin/lock-settings',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ action: 'clear' }),
      },
      0
    );

    if (res.status === 404 || !isJsonResponse(res)) {
      await applyLocalLockSettings('clear');
      return;
    }

    const data = (await res.json()) as {
      updated?: boolean;
      lockEnabled?: boolean;
      hasPassword?: boolean;
      hasRecoveryWord?: boolean;
      token?: string;
      passcodeUpdatedAt?: string | null;
      error?: string;
    };
    if (!res.ok || !data.updated || !data.token) {
      throw new Error(data.error || 'Could not clear admin password.');
    }
    setAdminToken(data.token);
    setAdminLockEnabled(false);
    setAdminHasPassword(false);
    setAdminHasRecoveryWord(false);
    setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || new Date().toISOString());
  };

  const lockAdminConsole = async () => {
    if (adminToken) {
      await apiFetchWithRetry(
        '/api/admin/logout',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        },
        0
      ).catch(() => {});
    }
    setAdminToken(null);
    setLocalAdminUnlocked(false);
    setRole(memberProfile?.role || 'member');
  };

  const signOut = async () => {
    await lockAdminConsole();
    if (fanToken) {
      await apiFetchWithRetry(
        '/api/auth/logout',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${fanToken}` },
        },
        0
      ).catch(() => {});
    }
    storeFanToken(null, false);
    setFanToken(null);
    setServerUser(null);
    await fbSignOut(auth).catch(() => {});
    setMemberProfile(null);
    setHasAdminDoc(false);
    setRole('member');
  };

  const updateMemberProfile = async (updates: Partial<Member>) => {
    const {
      role: _r,
      status: _s,
      uid: _u,
      email: _e,
      createdByAdmin: _cba,
      adminNotes: _an,
      ...safeUpdates
    } = updates;
    if (firebaseUser?.uid) {
      try {
        const ref = doc(db, 'members', firebaseUser.uid);
        await updateDoc(ref, safeUpdates);
        syncMemberToServerBestEffort({
          uid: firebaseUser.uid,
          email: firebaseUser.email || memberProfile?.email || '',
          displayName: safeUpdates.displayName || memberProfile?.displayName,
          cityId: safeUpdates.cityId ?? memberProfile?.cityId,
          segments: safeUpdates.segments ?? memberProfile?.segments,
          confirmed18Plus: safeUpdates.confirmed18Plus ?? memberProfile?.confirmed18Plus,
        });
        setMemberProfile((prev) => (prev ? { ...prev, ...safeUpdates } : null));
        return;
      } catch (err) {
        reportNonFatalFirestoreError(
          err,
          OperationType.UPDATE,
          `members/${firebaseUser.uid}`
        );
        throw new Error(formatFirebaseErrorMessage(err));
      }
    }

    if (fanToken) {
      const res = await apiFetchWithRetry(
        '/api/auth/profile',
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${fanToken}`,
          },
          body: JSON.stringify(safeUpdates),
        },
        0
      );
      if (res.ok && isJsonResponse(res)) {
        const data = (await res.json()) as { member?: Member };
        if (data.member) {
          setMemberProfile(data.member);
          return;
        }
      }
      setMemberProfile((prev) => (prev ? { ...prev, ...safeUpdates } : null));
    }
  };

  const currentUser = firebaseUser
    ? {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: memberProfile?.displayName || firebaseUser.displayName,
        emailVerified: Boolean(
          authRefreshTick >= 0 && (auth.currentUser?.emailVerified ?? firebaseUser.emailVerified)
        ),
        providerIds: firebaseUser.providerData.map((p) => p.providerId),
      }
    : serverUser
    ? {
        uid: serverUser.uid,
        email: memberProfile?.email || serverUser.email,
        displayName: memberProfile?.displayName || serverUser.displayName,
        emailVerified: true,
        providerIds: ['password'],
      }
    : null;

  const isAdmin = Boolean(hasFirebaseAdminRole || Boolean(adminToken) || localAdminUnlocked);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        memberProfile,
        role: isFirestoreAdmin && !isAdminRoleValue(role) ? 'super_admin' : role,
        isAdmin,
        isFirestoreAdmin,
        adminAccessDenied,
        adminToken,
        fanToken,
        adminLockEnabled,
        adminHasPassword,
        adminHasRecoveryWord,
        adminLockLoaded,
        adminPasscodeUpdatedAt,
        isLoading,
        is18PlusConfirmed,
        rememberedEmail,
        lastFirebaseError,
        clearLastFirebaseError,
        theme,
        toggleTheme,
        atmosphere,
        setAtmosphere,
        fxEnabled,
        toggleFxEnabled,
        confirm18Plus,
        selectedCityId,
        setSelectedCityId,
        cookieConsent,
        setCookieConsent,
        signIn,
        signUp,
        sendPasswordReset,
        changeUserPassword,
        signOut,
        syncFirestoreWithOneClick,
        ensureServerAdminSession,
        openAdminIfUnlocked,
        unlockAdminWithPassword,
        recoverAdminWithWord,
        setAdminPasswordLock,
        updateAdminRecoveryPhrase,
        toggleAdminLock,
        clearAdminPasswordLock,
        lockAdminConsole,
        updateMemberProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
