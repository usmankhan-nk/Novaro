import { NextResponse } from 'next/server';
import { errorMessage } from '@/app/api/_lib/responses';
import { isRecord } from '@/app/api/_lib/validation';
import { isSecureRequest } from '@/lib/session-cookie';
import {
  AdminAuthError,
  createAdminSession,
  isServerAuthConfigured,
  setSessionCookie,
} from '@/lib/server-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isServerAuthConfigured()) {
    return NextResponse.json(
      {
        success: false,
        serverAuthEnabled: false,
        error: 'Firebase Admin authentication is not configured.',
      },
      { status: 503 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const idToken = isRecord(body) && typeof body.idToken === 'string' ? body.idToken.trim() : '';
  const rememberMe = isRecord(body) && typeof body.rememberMe === 'boolean' ? body.rememberMe : true;

  if (!idToken) {
    return NextResponse.json(
      {
        success: false,
        serverAuthEnabled: true,
        error: 'A Firebase ID token is required.',
      },
      { status: 400 }
    );
  }

  try {
    const session = await createAdminSession(idToken, rememberMe);
    const response = NextResponse.json({
      success: true,
      serverAuthEnabled: true,
      user: session.user,
    });
    setSessionCookie(response, session.sessionCookie, session.maxAge, isSecureRequest(request));
    return response;
  } catch (error) {
    const status = error instanceof AdminAuthError ? error.status : 500;
    return NextResponse.json(
      {
        success: false,
        serverAuthEnabled: true,
        error: errorMessage(error, 'Unable to create an admin session.'),
      },
      { status }
    );
  }
}
