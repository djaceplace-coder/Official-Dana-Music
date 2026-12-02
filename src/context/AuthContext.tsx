import React, { createContext, useContext, useEffect, useState } from 'react';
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

interface AuthContextType {
  currentUser: { uid: string; email: string | null; displayName?: string | null } | null;
  memberProfile: Member | null;
  role: UserRole;
  isAdmin: boolean;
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
    currentPasscode: string,
    newPasscode: string,
    confirmPasscode: string
  ) => Promise<void>;
  lockAdminConsole: () => Promise<void>;
  updateMemberProfile: (updates: Partial<Member>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const VALID_ATMOSPHERES = new Set<ThemeAtmosphere>(['adaptive', 'vinyl', 'biel', 'montreux']);

function formatFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many login attempts. Please wait a few minutes and try again.';
    case 'auth/operation-not-allowed':
      return 'Email & Password sign-in is not yet enabled in your Firebase project. Enable Authentication -> Sign-in method -> Email/Password in the Firebase Console.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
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

  // Server-verified Admin session token held strictly in memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminPasscodeUpdatedAt, setAdminPasscodeUpdatedAt] = useState<string | null>(null);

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
    }
  };

  // Listen to Firebase Auth Email/Password sessions
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const docRef = doc(db, 'members', user.uid);
          const snap = await getDoc(docRef);

          if (!snap.exists()) {
            const confirmed = localStorage.getItem('dana_confirmed_18_plus') === 'true';
            const newProfile: Member = {
              uid: user.uid,
              email: (user.email || '').toLowerCase(),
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
          } else {
            await updateDoc(docRef, {
              lastLoginAt: new Date().toISOString(),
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

  // Real-time listener on the signed-in member's own profile
  useEffect(() => {
    if (!firebaseUser?.uid) {
      setMemberProfile(null);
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
          if (data.cityId && !selectedCityId) {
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
  }, [firebaseUser?.uid, adminToken, selectedCityId]);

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

      const newMember: Member = {
        uid,
        email: cleanEmail,
        displayName: cleanName || cleanEmail.split('@')[0] || 'Diary Club Member',
        role: 'member',
        ...(cityId ? { cityId } : {}),
        segments: segments.length > 0 ? segments : ['diary_club'],
        confirmed18Plus: is18PlusConfirmed,
        ...(is18PlusConfirmed ? { confirmed18PlusAt: new Date().toISOString() } : {}),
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

      await setDoc(doc(db, 'members', uid), newMember);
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
      throw new Error(formatFirebaseAuthError(err));
    }
  };

  const verifyAdminPasscode = async (passcode: string) => {
    const res = await fetch('/api/admin/verify-passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      authenticated?: boolean;
      token?: string;
      passcodeUpdatedAt?: string;
      error?: string;
    };
    if (!res.ok || !data.authenticated || !data.token) {
      throw new Error(data.error || 'Incorrect 8-digit admin passcode.');
    }
    setAdminToken(data.token);
    setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || null);
    setRole('super_admin');
  };

  const changeAdminPasscode = async (
    currentPasscode: string,
    newPasscode: string,
    confirmPasscode: string
  ) => {
    if (!adminToken) {
      throw new Error('Admin session expired. Please unlock the console again.');
    }
    const res = await fetch('/api/admin/change-passcode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ currentPasscode, newPasscode, confirmPasscode }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      updated?: boolean;
      token?: string;
      passcodeUpdatedAt?: string;
      error?: string;
    };
    if (!res.ok || !data.updated || !data.token) {
      throw new Error(data.error || 'Could not update admin passcode.');
    }
    setAdminToken(data.token);
    setAdminPasscodeUpdatedAt(data.passcodeUpdatedAt || new Date().toISOString());
  };

  const lockAdminConsole = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setRole(memberProfile?.role || 'member');
  };

  const signOut = async () => {
    await lockAdminConsole();
    await fbSignOut(auth);
    setMemberProfile(null);
    setRole('member');
  };

  const updateMemberProfile = async (updates: Partial<Member>) => {
    if (!firebaseUser?.uid) return;
    const { role: _r, status: _s, uid: _u, ...safeUpdates } = updates;
    const ref = doc(db, 'members', firebaseUser.uid);
    await updateDoc(ref, safeUpdates);
    setMemberProfile((prev) => (prev ? { ...prev, ...safeUpdates } : null));
  };

  const currentUser = firebaseUser
    ? {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: memberProfile?.displayName || firebaseUser.displayName,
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
