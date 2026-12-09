import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isPrimaryAdminEmail } from '../firebase';
import { ensureUserProfile } from '../services/forgeService';
import { UserProfile } from '../types/forge';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  sendResetPasswordEmail: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshUserState: () => Promise<void>;
  signOutUser: () => Promise<void>;
  setProfileState: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in the Firebase Console.';
    default:
      return error instanceof Error ? error.message : 'Authentication request failed.';
  }
}

function isAllowedAdminRole(data: Record<string, unknown> | undefined): boolean {
  if (!data || data.role === undefined || data.role === null || data.role === '') {
    return true;
  }
  const role = String(data.role).trim().toLowerCase();
  return role === 'admin' || role === 'super_admin';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncUserMetadata = useCallback(
    async (currentUser: User | null, seq: number, getSeq: () => number) => {
      if (!currentUser) {
        if (seq === getSeq()) {
          setIsAdmin(false);
          setProfile(null);
          setAuthReady(true);
        }
        return;
      }

      let adminFlag = false;
      if (currentUser.emailVerified) {
        if (isPrimaryAdminEmail(currentUser.email)) {
          adminFlag = true;
        } else {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
            adminFlag =
              adminDoc.exists() &&
              isAllowedAdminRole(adminDoc.data() as Record<string, unknown> | undefined);
          } catch (err) {
            console.warn('Admin record lookup skipped or denied:', err);
            adminFlag = false;
          }
        }
      }

      let loadedProfile: UserProfile | null = null;
      let profileSyncError: string | null = null;
      try {
        loadedProfile = await ensureUserProfile(currentUser);
      } catch (err) {
        console.error('Failed to synchronize user profile:', err);
        profileSyncError =
          err instanceof Error
            ? err.message
            : 'Unable to synchronize your member profile.';
        loadedProfile = null;
      }

      if (seq === getSeq()) {
        setIsAdmin(adminFlag);
        setProfile(loadedProfile);
        if (profileSyncError) {
          setAuthError(profileSyncError);
        }
        setAuthReady(true);
      }
    },
    []
  );

  useEffect(() => {
    let checkSeq = 0;
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      const seq = ++checkSeq;
      setUser(currentUser);
      setIsAdmin(false);
      void syncUserMetadata(currentUser, seq, () => checkSeq);
    });

    return () => {
      checkSeq++;
      unsubscribe();
    };
  }, [syncUserMetadata]);

  const clearAuthError = () => setAuthError(null);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const ensured = await ensureUserProfile(cred.user);
      setProfile(ensured);
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        email.trim().toLowerCase(),
        password
      );
      const ensured = await ensureUserProfile(cred.user);
      setProfile(ensured);
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const registerWithEmail = async (
    fullName: string,
    email: string,
    password: string
  ) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim().toLowerCase(),
        password
      );
      await updateProfile(cred.user, { displayName: fullName.trim() });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Account still created even if verification email throttled
      }
      const ensured = await ensureUserProfile(cred.user, fullName.trim());
      setProfile(ensured);
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const sendResetPasswordEmail = async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const resendVerificationEmail = async () => {
    setAuthError(null);
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const refreshUserState = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed);
    if (refreshed.emailVerified) {
      if (isPrimaryAdminEmail(refreshed.email)) {
        setIsAdmin(true);
      } else {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', refreshed.uid));
          setIsAdmin(
            adminDoc.exists() &&
              isAllowedAdminRole(adminDoc.data() as Record<string, unknown> | undefined)
          );
        } catch (err) {
          console.warn('Admin status check failed during refresh:', err);
          setIsAdmin(false);
        }
      }
    }
    try {
      const ensured = await ensureUserProfile(refreshed);
      setProfile(ensured);
    } catch (err) {
      console.error('Failed to reload user profile:', err);
      setAuthError(
        err instanceof Error ? err.message : 'Unable to refresh your user profile.'
      );
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      setProfile(null);
      setIsAdmin(false);
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      setAuthError(msg);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        authError,
        clearAuthError,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        sendResetPasswordEmail,
        resendVerificationEmail,
        refreshUserState,
        signOutUser,
        setProfileState: setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
