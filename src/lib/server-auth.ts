import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { getAdminAuth, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { getServerDataMode, type ServerDataMode } from '@/lib/env';
import { hasSessionCookie, SESSION_COOKIE } from '@/lib/session-cookie';

export { hasSessionCookie, isSecureRequest, SESSION_COOKIE } from '@/lib/session-cookie';

export const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

export interface AdminIdentity {
  uid: string;
  email: string;
  name: string;
  role: 'super_admin';
}

export class AdminAuthError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function isServerAuthConfigured(): boolean {
  return isFirebaseAdminConfigured();
}

export function getServerMode(): ServerDataMode {
  return getServerDataMode();
}

export function safeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function toAdminIdentity(decoded: {
  uid: string;
  email?: string;
  name?: string;
  admin?: boolean;
}): AdminIdentity | null {
  if (decoded.admin !== true) return null;
  if (!decoded.email) return null;

  return {
    uid: decoded.uid,
    email: decoded.email,
    name: decoded.name || decoded.email.split('@')[0],
    role: 'super_admin',
  };
}

export async function createAdminSession(idToken: string, rememberMe = true) {
  const auth = getAdminAuth();
  if (!auth) {
    throw new AdminAuthError('Firebase Admin authentication is not configured.', 503);
  }

  let uid: string;
  try {
    const decoded = await auth.verifyIdToken(idToken, true);
    uid = decoded.uid;
  } catch {
    throw new AdminAuthError('The sign-in token is invalid or has expired.', 401);
  }

  let identity: AdminIdentity | null;
  let emailVerified = false;
  try {
    const user = await auth.getUser(uid);
    emailVerified = user.emailVerified;
    identity = toAdminIdentity({
      uid: user.uid,
      email: user.email,
      name: user.displayName || undefined,
      admin: user.customClaims?.admin === true,
    });
  } catch {
    identity = null;
  }

  if (!identity) {
    throw new AdminAuthError('This account is not authorized to access the admin dashboard.', 403);
  }

  if (!emailVerified) {
    throw new AdminAuthError('Verify your email address before signing in to the admin dashboard.', 403);
  }

  const expiresIn = rememberMe ? SESSION_MAX_AGE * 1000 : 12 * 60 * 60 * 1000;
  const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn });

  return {
    sessionCookie,
    maxAge: Math.floor(expiresIn / 1000),
    user: {
      id: identity.uid,
      fullName: identity.name,
      email: identity.email,
      role: identity.role,
      createdAt: new Date(0).toISOString(),
    },
  };
}

export async function getSessionAdmin(): Promise<AdminIdentity | null> {
  const auth = getAdminAuth();
  if (!auth) return null;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!hasSessionCookie(token)) return null;

  try {
    const decoded = await auth.verifySessionCookie(token, true);
    return toAdminIdentity(decoded);
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminIdentity> {
  const admin = await getSessionAdmin();
  if (!admin) {
    throw new AdminAuthError('Administrator authentication is required.', 401);
  }
  return admin;
}

export async function revokeAdminSessions(uid: string): Promise<void> {
  const auth = getAdminAuth();
  if (!auth) return;
  await auth.revokeRefreshTokens(uid);
}

export function setSessionCookie(
  response: NextResponse,
  token: string,
  maxAge: number = SESSION_MAX_AGE,
  secure: boolean = process.env.NODE_ENV === 'production'
): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge,
  });
}

export function clearSessionCookie(
  response: NextResponse,
  secure: boolean = process.env.NODE_ENV === 'production'
): void {
  response.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
