'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { apiRequest, setDataMode } from '@/lib/data/store';
import { getFirebaseAuth, isFirebaseClientConfigured } from '@/lib/firebase/client';
import { AuthService } from '@/services/auth-service';
import type { AdminSession, AdminUser } from '@/types/admin';

export type AuthDataMode = 'cloud' | 'local-dev' | 'unconfigured';

export interface AuthContextType {
  session: AdminSession | null;
  user: AdminUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  hasExistingAdmins: boolean;
  dataMode: AuthDataMode;
  sessionCheckFailed: boolean;
  pendingVerificationEmail: string | null;
  sendVerificationEmail: () => Promise<AuthResult>;
  refreshVerificationStatus: () => Promise<AuthResult>;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<AuthResult>;
  signup: (fullName: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
}

type AuthResult = { success: boolean; error?: string; requiresVerification?: boolean };

interface SessionStatusPayload {
  dataMode?: unknown;
  authenticated?: unknown;
  user?: unknown;
}

interface AdminLoginPayload {
  success?: boolean;
  user?: unknown;
  error?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function normalizeDataMode(value: unknown): AuthDataMode {
  if (value === 'cloud' || value === 'local-dev') return value;
  return 'unconfigured';
}

function fallbackDataMode(): AuthDataMode {
  if (isFirebaseClientConfigured()) return 'cloud';
  return process.env.NODE_ENV === 'production' ? 'unconfigured' : 'local-dev';
}

function parseSessionUser(value: unknown): AdminUser | null {
  if (!isRecord(value)) return null;

  const email = asString(value.email).trim();
  if (!email) return null;

  return {
    id: asString(value.id) || email,
    fullName: asString(value.fullName) || email.split('@')[0],
    email,
    role: 'super_admin',
    createdAt: asString(value.createdAt) || new Date(0).toISOString(),
  };
}

function toUiSession(user: AdminUser, rememberMe: boolean): AdminSession {
  const duration = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;

  return {
    user: {
      id: user.id,
      fullName: user.fullName || user.email || 'Administrator',
      email: user.email,
      role: user.role === 'super_admin' ? 'super_admin' : 'demo_admin',
      createdAt: user.createdAt || new Date(0).toISOString(),
    },
    token: '',
    expiresAt: Date.now() + duration,
  };
}

function firebaseErrorCode(error: unknown): string {
  return isRecord(error) && typeof error.code === 'string' ? error.code : '';
}

function friendlyAuthError(error: unknown, fallback: string): string {
  const code = firebaseErrorCode(error);

  if (code === 'auth/invalid-email') return 'Enter a valid email address.';
  if (code === 'auth/user-disabled') return 'This account has been disabled. Please contact the owner.';
  if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
    return 'Invalid email address or password. Please verify your credentials.';
  }
  if (code === 'auth/too-many-requests') return 'Too many attempts. Please wait a moment and try again.';
  if (code === 'auth/network-request-failed') return 'Network unavailable. Check your connection and try again.';
  if (code === 'auth/email-already-in-use') return 'An account with this email address already exists.';
  if (code === 'auth/weak-password') return 'Password must be at least 8 characters.';
  if (code === 'auth/requires-recent-login') return 'Please sign out and sign in again before changing your password.';

  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

function safeErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim() ? error.message : fallback;
}

function logAuthDiagnostic(context: string, error: unknown): void {
  if (process.env.NODE_ENV === 'production') return;
  console.error(`[novaro-auth] ${context}:`, firebaseErrorCode(error) || 'unknown');
}

async function signOutFirebaseClient(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;

  try {
    await signOut(auth);
  } catch {
    return;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dataMode, setDataModeState] = useState<AuthDataMode>('unconfigured');
  const [sessionCheckFailed, setSessionCheckFailed] = useState(false);
  const [hasExistingAdmins, setHasExistingAdmins] = useState(true);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const pendingRememberMe = useRef(true);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    const applyDataMode = (mode: AuthDataMode) => {
      setDataModeState(mode);
      setDataMode(mode === 'cloud' ? 'cloud' : 'local');
    };

    const load = async () => {
      try {
        const response = await fetch('/api/admin/session', {
          cache: 'no-store',
          credentials: 'same-origin',
        });
        const payload: unknown = response.ok ? await response.json().catch(() => null) : null;
        const status: SessionStatusPayload = isRecord(payload) ? payload : {};
        const mode = normalizeDataMode(status.dataMode);
        const user = parseSessionUser(status.user);

        if (cancelled) return;

        applyDataMode(mode);
        setSessionCheckFailed(false);
        setSession(
          status.authenticated === true && user
            ? toUiSession(user, true)
            : mode === 'local-dev'
              ? AuthService.getSession()
              : null
        );
        setHasExistingAdmins(mode === 'local-dev' ? AuthService.hasAdminAccount() : true);
      } catch {
        if (cancelled) return;

        const mode = fallbackDataMode();
        applyDataMode(mode);
        setSessionCheckFailed(true);
        setSession(mode === 'local-dev' ? AuthService.getSession() : null);
        setHasExistingAdmins(mode === 'local-dev' ? AuthService.hasAdminAccount() : true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const completeAdminSession = useCallback(
    async (idToken: string, rememberMe: boolean): Promise<AuthResult> => {
      try {
        const result = await apiRequest<AdminLoginPayload>('/api/admin/login', {
          method: 'POST',
          body: JSON.stringify({ idToken, rememberMe }),
        });
        const user = parseSessionUser(result.user);

        if (!result.success || !user) {
          await signOutFirebaseClient();
          setPendingVerificationEmail(null);
          return {
            success: false,
            error: result.error || 'This account is not authorized to access the admin dashboard.',
          };
        }

        setSession(toUiSession(user, rememberMe));
        setHasExistingAdmins(true);
        setPendingVerificationEmail(null);
        return { success: true };
      } catch (error) {
        logAuthDiagnostic('session', error);
        await signOutFirebaseClient();
        setPendingVerificationEmail(null);
        return {
          success: false,
          error: safeErrorMessage(error, 'Unable to create an admin session.'),
        };
      }
    },
    []
  );

  const login = useCallback(
    async (email: string, password: string, rememberMe = true): Promise<AuthResult> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        return { success: false, error: 'Enter both your email address and password.' };
      }

      setIsLoading(true);

      try {
        if (dataMode === 'cloud') {
          const auth = getFirebaseAuth();
          if (!auth || !isFirebaseClientConfigured()) {
            await signOutFirebaseClient();
            return { success: false, error: 'Firebase credentials are required before admin login can work.' };
          }

          try {
            const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
            if (!credential.user.emailVerified) {
              pendingRememberMe.current = rememberMe;
              setPendingVerificationEmail(credential.user.email || cleanEmail);
              return { success: false, requiresVerification: true };
            }
            const idToken = await credential.user.getIdToken();
            return await completeAdminSession(idToken, rememberMe);
          } catch (error) {
            logAuthDiagnostic('signIn', error);
            await signOutFirebaseClient();
            return {
              success: false,
              error: friendlyAuthError(error, 'Unable to sign in with Firebase. Please try again.'),
            };
          }
        }

        if (dataMode === 'local-dev') {
          const result = await AuthService.login(cleanEmail, password, rememberMe);
          if (!result.success || !result.session) {
            return { success: false, error: result.error || 'Authentication failed.' };
          }

          setSession(result.session);
          setHasExistingAdmins(AuthService.hasAdminAccount());
          return { success: true };
        }

        return { success: false, error: 'Firebase credentials are required before admin login can work.' };
      } catch (error) {
        logAuthDiagnostic('login', error);
        return {
          success: false,
          error: friendlyAuthError(error, 'Authentication is temporarily unavailable.'),
        };
      } finally {
        setIsLoading(false);
      }
    },
    [completeAdminSession, dataMode]
  );

  const sendVerificationEmail = useCallback(async (): Promise<AuthResult> => {
    const user = getFirebaseAuth()?.currentUser;
    if (!user) {
      setPendingVerificationEmail(null);
      return { success: false, error: 'Your verification session expired. Sign in again.' };
    }

    try {
      await sendEmailVerification(user);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: friendlyAuthError(error, 'Unable to send the verification email. Please try again.'),
      };
    }
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<AuthResult> => {
    const user = getFirebaseAuth()?.currentUser;
    if (!user) {
      setPendingVerificationEmail(null);
      return { success: false, error: 'Your verification session expired. Sign in again.' };
    }

    try {
      await user.reload();
      if (!user.emailVerified) {
        return {
          success: false,
          error: 'Your email is not verified yet. Open the verification link in your email and try again.',
        };
      }
      const idToken = await user.getIdToken();
      return await completeAdminSession(idToken, pendingRememberMe.current);
    } catch (error) {
      return {
        success: false,
        error: friendlyAuthError(error, 'Unable to refresh verification status. Please try again.'),
      };
    }
  }, [completeAdminSession]);

  const signup = useCallback(
    async (fullName: string, email: string, password: string): Promise<AuthResult> => {
      if (dataMode !== 'local-dev') {
        return {
          success: false,
          error: 'Public admin signup is disabled. Create the admin in the Firebase Console or with the Admin SDK and set the custom claim { admin: true }.',
        };
      }

      setIsLoading(true);

      try {
        const result = await AuthService.registerAdmin(fullName, email, password);
        if (!result.success || !result.user) {
          return { success: false, error: result.error || 'Registration failed.' };
        }

        setSession(toUiSession(result.user, true));
        setHasExistingAdmins(AuthService.hasAdminAccount());
        return { success: true };
      } catch {
        return { success: false, error: 'Registration is temporarily unavailable.' };
      } finally {
        setIsLoading(false);
      }
    },
    [dataMode]
  );

  const logout = useCallback(() => {
    void (async () => {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          credentials: 'same-origin',
        });
      } catch {}

      const auth = getFirebaseAuth();
      if (auth) {
        try {
          await signOut(auth);
        } catch {}
      }

      AuthService.logout();
      setSession(null);
      setSessionCheckFailed(false);
      setPendingVerificationEmail(null);
      router.replace('/admin/login');
    })();
  }, [router]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<AuthResult> => {
      if (newPassword.length < 8) {
        return { success: false, error: 'New password must be at least 8 characters.' };
      }

      if (dataMode !== 'cloud') {
        return {
          success: false,
          error: 'Password changes require Firebase Authentication and are unavailable in local development mode.',
        };
      }

      const auth = getFirebaseAuth();
      const currentUser = auth?.currentUser;
      if (!auth || !currentUser || !currentUser.email) {
        return { success: false, error: 'No authenticated Firebase user was found. Sign in again.' };
      }

      try {
        const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
        await reauthenticateWithCredential(currentUser, credential);
        await updatePassword(currentUser, newPassword);
        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: friendlyAuthError(error, 'Unable to change your password. Please try again.'),
        };
      }
    },
    [dataMode]
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<AuthResult> => {
      const cleanEmail = email.trim();
      if (!cleanEmail) {
        return { success: false, error: 'Enter an email address to send a reset link.' };
      }

      if (dataMode !== 'cloud') {
        return {
          success: false,
          error: 'Password reset requires Firebase Authentication and is unavailable in local development mode.',
        };
      }

      const auth = getFirebaseAuth();
      if (!auth) {
        return { success: false, error: 'Firebase credentials are required before password reset can work.' };
      }

      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: friendlyAuthError(error, 'Unable to send the password reset email. Please try again.'),
        };
      }
    },
    [dataMode]
  );

  const user = session?.user ?? null;
  const isAuthenticated = Boolean(session);
  const isAdmin = Boolean(
    session && (session.user.role === 'super_admin' || (dataMode === 'local-dev' && session.user.role === 'demo_admin'))
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        isLoading,
        isAuthenticated,
        isAdmin,
        hasExistingAdmins,
        dataMode,
        sessionCheckFailed,
        pendingVerificationEmail,
        sendVerificationEmail,
        refreshVerificationStatus,
        login,
        signup,
        logout,
        changePassword,
        sendPasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
