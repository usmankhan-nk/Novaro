import { NextResponse } from 'next/server';
import { isSecureRequest } from '@/lib/session-cookie';
import { clearSessionCookie, getSessionAdmin, revokeAdminSessions } from '@/lib/server-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const admin = await getSessionAdmin();
    if (admin) {
      await revokeAdminSessions(admin.uid);
    }
  } catch {}

  const response = NextResponse.json({ success: true });
  clearSessionCookie(response, isSecureRequest(request));
  return response;
}
