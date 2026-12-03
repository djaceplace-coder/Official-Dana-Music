import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signOut as fbSignOut,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { Member, UserRole } from '../types/database';

export type ThemeAtmosphere = 'adaptive' | 'vinyl' | 'biel' | 'montreux';

const FAN_LOCAL_TOKEN_KEY = 'dana_member_token';
const FAN_SESSION_TOKEN_KEY = 'dana_member_session_token';

interface AuthContextType {
  currentUser: { uid: string; email: string | null; displayName?: string | null } | null;
  memberProfile: Member | null;
  role: UserRole;
  isAdmin: boolean;
  adminToken: string | null;
  fanToken: string | null;
  adminPasscodeUpdatedAt: string | null;
  isLoading: boolean;
  is18PlusConfirmed: boolean;
  rememberedEmail: string;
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
  signOut: () => Promise<void>;
  verifyAdminPasscode: (passcode: string) => Promise<void>;
  changeAdminPasscode: (
    newPasscode: string,
    confirmPasscode: string,
    currentPasscode?: string
  ) => Promise<void>;
  resetAdminPasscodeToDefault: () => Promise<void>;
  lockAdminConsole: () => Promise<void>;
  updateMemberProfile: (updates: Partial<Member>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const VALID_ATMOSPHERES = new Set<ThemeAtmosphere>(['adaptive', 'vinyl', 'biel', 'montreux']);

async function apiFetchWithRetry(
  url: string,
  init: RequestInit = {},
  retries = 2
): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        credentials: 'include',
        ...init,
      });
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
        continue;
      }
    }
  }
  const errMsg = lastErr instanceof Error ? lastErr.message : '';
  if (errMsg.toLowerCase().includes('fetch') || errMsg.toLowerCase().includes('network')) {
    throw new Error(
      'Unable to reach the DANA Management server right now. Please wait a second and try again.'
    );
  }
  throw lastErr instanceof Error ? lastErr : new Error('Connection to server failed.');
}

export class PreviewCookieBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PreviewCookieBlockedError';
  }
}

async function parseApiJson<T>(res: Response): Promise<T> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (
    res.type === 'opaqueredirect' ||
    res.url.includes('__cookie_check') ||
    !contentType.includes('application/json')
  ) {
    const bodyText = await res.text().catch(() => '');
    if (
      res.url.includes('__cookie_check') ||
      bodyText.includes('__cookie_check') ||
      bodyText.includes('_aistudio-iframe') ||
      bodyText.includes('Cookie check')
    ) {
      throw new PreviewCookieBlockedError(
        'Preview session cookie was interrupted or blocked by browser privacy settings. Click "Refresh Preview Session" or open the app in a new tab, then enter your 8-digit passcode.'
      );
    }
    throw new Error(
      `Server returned an unexpected response (${res.status || 'network'}). Please refresh the page and try again.`
    );
  }

  return (await res.json().catch(() => ({}))) as T;
}

function formatFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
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
      return 'Too many login attempts. Please wait a few minutes and try again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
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

function syncMemberToServerBestEffort(member: {
  uid: string;
  email: string;
  displayName?: string;
  cityId?: string;
  segments?: string[];
  confirmed18Plus?: boolean;
}) {
  if (!member.uid || !member.email) return;
  fetch('/api/auth/sync-member', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(member),
  }).catch(() => {});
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
  const [role, setRole] = useState<UserRole>('member');
  const [isLoading, setIsLoading] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [atmosphere, setAtmosphereState] = useState<ThemeAtmosphere>('adaptive');
  const [fxEnabled, setFxEnabled] = useState<boolean>(true);
  const [is18PlusConfirmed, setIs18PlusConfirmed] = useState(false);
  const [selectedCityId, setSelectedCityIdState] = useState<string | null>(null);
  const [cookieConsent, setCookieConsentState] = useState<'all' | 'essential' | null>(null);
  const [rememberedEmail, setRememberedEmail] = useState<string>('');

  // Server-verified Admin session token held strictly in memory
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminPasscodeUpdatedAt, setAdminPasscodeUpdatedAt] = useState<string | null>(null);

  const signingUpRef = useRef(false);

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

    // Restore server-backed Diary Club session if present
    const existingFanToken = loadStoredFanToken();
    if (existingFanToken) {
      apiFetchWithRetry('/api/auth/session', {
        headers: { Authorization: `Bearer ${existingFanToken}` },
      })
        .then(async (res) => {
          if (!res.ok) throw new Error('expired');
          const data = (await res.json()) as { authenticated?: boolean; member?: Member };
          if (data.authenticated && data.member) {
            setFanToken(existingFanToken);
            setServerUser({
              uid: data.member.uid,
              email: data.member.email || null,
              displayName: data.member.displayName,
            });
            setMemberProfile(data.member);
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
        console.warn('Age flag persistence note:', e);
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

  // Listen to Firebase Auth sessions when Firebase Auth is used
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && !signingUpRef.current) {
        const cleanEmail = (user.email || '').toLowerCase();
        try {
          const docRef = doc(db, 'members', user.uid);
          const snap = await getDoc(docRef);

          if (!snap.exists()) {
            const confirmed = localStorage.getItem('dana_confirmed_18_plus') === 'true';
            const newProfile: Member = {
              uid: user.uid,
              email: cleanEmail,
              displayName: user.displayName || user.email?.split('@')[0] || 'Diary Club Member',
              role: 'member',
              segments: ['diary_club'],
              confirmed18Plus: confirmed,
              ...(confirmed ? { confirmed18PlusAt: new Date().toISOString() } : {}),
              language: 'en',
              notificationPrefs: {
                shows: true,
                presales: true,
                music: true,
                offers: false,
                messages: true,
              },
              status: 'active',
              lastLoginAt: new Date().toISOString(),
              createdAt: new Date().toISOString(),
            };
            await setDoc(docRef, newProfile);
            syncMemberToServerBestEffort({
              uid: user.uid,
              email: cleanEmail,
              displayName: newProfile.displayName,
              segments: newProfile.segments,
              confirmed18Plus: confirmed,
            });
          } else {
            const data = snap.data() as Member;
            await updateDoc(docRef, {
              lastLoginAt: new Date().toISOString(),
            });
            syncMemberToServerBestEffort({
              uid: user.uid,
              email: cleanEmail || data.email || '',
              displayName: data.displayName || user.displayName || undefined,
              cityId: data.cityId,
              segments: data.segments,
              confirmed18Plus: data.confirmed18Plus,
            });
          }
        } catch (err) {
          console.warn('Member sync check:', err);
        }
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Real-time listener on the signed-in Firebase member's profile
  useEffect(() => {
    if (!firebaseUser?.uid) {
      if (!serverUser) {
        setMemberProfile(null);
      }
      setRole(adminToken ? 'super_admin' : 'member');
      return;
    }

    const docRef = doc(db, 'members', firebaseUser.uid);
    const unsubMember = onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Member;
          setMemberProfile(data);
          if (data.confirmed18Plus) {
            setIs18PlusConfirmed(true);
          }
          if (data.cityId && !localStorage.getItem('dana_selected_city')) {
            setSelectedCityId(data.cityId);
          }
          setRole(adminToken ? 'super_admin' : data.role || 'member');
        } else {
          setRole(adminToken ? 'super_admin' : 'member');
        }
      },
      (err) => {
        console.warn('Member profile listener warning:', err.message);
      }
    );

    return () => unsubMember();
  }, [firebaseUser?.uid, serverUser, adminToken]);

  const signInWithServer = async (cleanEmail: string, pass: string, rememberMe: boolean) => {
    const res = await apiFetchWithRetry('/api/auth/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password: pass, rememberMe }),
    });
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
    if (data.member.cityId) {
      setSelectedCityId(data.member.cityId);
    }
    if (rememberMe) {
      localStorage.setItem('dana_remembered_email', cleanEmail);
      setRememberedEmail(cleanEmail);
    } else {
      localStorage.removeItem('dana_remembered_email');
      setRememberedEmail('');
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
    const res = await apiFetchWithRetry('/api/auth/signup', {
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
    });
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
    if (cityId) {
      setSelectedCityId(cityId);
    }
    if (rememberMe) {
      localStorage.setItem('dana_remembered_email', cleanEmail);
      setRememberedEmail(cleanEmail);
    } else {
      localStorage.removeItem('dana_remembered_email');
      setRememberedEmail('');
    }
  };

  const signIn = async (email: string, pass: string, rememberMe = true) => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      await signInWithEmailAndPassword(auth, cleanEmail, pass);
      if (rememberMe) {
        localStorage.setItem('dana_remembered_email', cleanEmail);
        setRememberedEmail(cleanEmail);
      } else {
        localStorage.removeItem('dana_remembered_email');
        setRememberedEmail('');
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/operation-not-allowed' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/user-not-found' ||
        code === 'auth/wrong-password' ||
        code === 'auth/network-request-failed'
      ) {
        await signInWithServer(cleanEmail, pass, rememberMe);
        return;
      }
      throw new Error(formatFirebaseAuthError(err));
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
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    signingUpRef.current = true;
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
      const uid = cred.user.uid;

      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
      }

      const now = new Date().toISOString();
      const newMember: Member = {
        uid,
        email: cleanEmail,
        displayName: cleanName || cleanEmail.split('@')[0] || 'Diary Club Member',
        role: 'member',
        ...(cityId ? { cityId } : {}),
        segments: segments.length > 0 ? segments : ['diary_club'],
        confirmed18Plus: is18PlusConfirmed,
        ...(is18PlusConfirmed ? { confirmed18PlusAt: now } : {}),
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

      await setDoc(doc(db, 'members', uid), newMember, { merge: true }).catch(() => {});
      syncMemberToServerBestEffort({
        uid,
        email: cleanEmail,
        displayName: newMember.displayName,
        cityId,
        segments: newMember.segments,
        confirmed18Plus: is18PlusConfirmed,
      });

      setMemberProfile(newMember);
      if (cityId) {
        setSelectedCityId(cityId);
      }
      if (rememberMe) {
        localStorage.setItem('dana_remembered_email', cleanEmail);
        setRememberedEmail(cleanEmail);
      } else {
        localStorage.removeItem('dana_remembered_email');
        setRememberedEmail('');
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/network-request-failed') {
        await signUpWithServer(cleanEmail, pass, cleanName, cityId, segments, rememberMe);
        return;
      }
      throw new Error(formatFirebaseAuthError(err));
    } finally {
      signingUpRef.current = false;
    }
  };

  const verifyAdminPasscode = async (passcode: string) => {
    const cleaned = passcode.replace(/\D/g, '');
    const res = await apiFetchWithRetry('/api/admin/verify-passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: cleaned }),
    });
    const data = await parseApiJson<{
      authenticated?: boolean;
      token?: string;
      passcodeUpdatedAt?: string;
      error?: string;
    }>(res);
    if (!res.ok || !data.authenticated || !data.token) {
      throw new Error(data.error || 'Incorrect 8-digit admin passcode.');
    }
    setAdminToken(data.token);
    setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || null);
    setRole('super_admin');
  };

  const changeAdminPasscode = async (
    newPasscode: string,
    confirmPasscode: string,
    currentPasscode?: string
  ) => {
    if (!adminToken) {
      throw new Error('Admin session expired. Please unlock the console again.');
    }
    const payload: Record<string, string> = {
      newPasscode: newPasscode.replace(/\D/g, ''),
      confirmPasscode: confirmPasscode.replace(/\D/g, ''),
    };
    if (currentPasscode && currentPasscode.trim()) {
      payload.currentPasscode = currentPasscode.replace(/\D/g, '');
    }
    const res = await apiFetchWithRetry('/api/admin/change-passcode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson<{
      updated?: boolean;
      token?: string;
      passcodeUpdatedAt?: string;
      error?: string;
    }>(res);
    if (!res.ok || !data.updated || !data.token) {
      throw new Error(data.error || 'Could not update admin passcode.');
    }
    setAdminToken(data.token);
    setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || new Date().toISOString());
  };

  const resetAdminPasscodeToDefault = async () => {
    if (!adminToken) {
      throw new Error('Admin session expired. Please unlock the console again.');
    }
    const res = await apiFetchWithRetry('/api/admin/change-passcode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ action: 'reset_default' }),
    });
    const data = await parseApiJson<{
      updated?: boolean;
      token?: string;
      passcodeUpdatedAt?: string;
      error?: string;
    }>(res);
    if (!res.ok || !data.updated || !data.token) {
      throw new Error(data.error || 'Could not reset admin passcode.');
    }
    setAdminToken(data.token);
    setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || new Date().toISOString());
  };

  const lockAdminConsole = async () => {
    if (adminToken) {
      await apiFetchWithRetry('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setRole(memberProfile?.role || 'member');
  };

  const signOut = async () => {
    await lockAdminConsole();
    if (fanToken) {
      await apiFetchWithRetry('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${fanToken}` },
      }).catch(() => {});
    }
    storeFanToken(null, false);
    setFanToken(null);
    setServerUser(null);
    await fbSignOut(auth).catch(() => {});
    setMemberProfile(null);
    setRole('member');
  };

  const updateMemberProfile = async (updates: Partial<Member>) => {
    const { role: _r, status: _s, uid: _u, ...safeUpdates } = updates;
    if (firebaseUser?.uid) {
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
    }

    if (fanToken) {
      const res = await apiFetchWithRetry('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${fanToken}`,
        },
        body: JSON.stringify(safeUpdates),
      });
      if (res.ok) {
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
      }
    : serverUser
    ? {
        uid: serverUser.uid,
        email: memberProfile?.email || serverUser.email,
        displayName: memberProfile?.displayName || serverUser.displayName,
      }
    : null;

  const isAdmin = Boolean(adminToken);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        memberProfile,
        role,
        isAdmin,
        adminToken,
        fanToken,
        adminPasscodeUpdatedAt,
        isLoading,
        is18PlusConfirmed,
        rememberedEmail,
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
        signOut,
        verifyAdminPasscode,
        changeAdminPasscode,
        resetAdminPasscodeToDefault,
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
