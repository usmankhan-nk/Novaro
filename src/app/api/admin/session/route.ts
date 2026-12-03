import { NextResponse } from 'next/server';
import { getAdminAuth } from '@/lib/firebase/admin';
import { getSessionAdmin } from '@/lib/server-auth';
import { getServerCapabilities } from '@/app/api/_lib/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const capabilities = getServerCapabilities();
  const admin = await getSessionAdmin();

  if (!admin) {
    return NextResponse.json({ ...capabilities, authenticated: false });
  }

  let createdAt = new Date(0).toISOString();
  const auth = getAdminAuth();
  if (auth) {
    try {
      const user = await auth.getUser(admin.uid);
      createdAt = user.metadata.creationTime || createdAt;
    } catch {
      createdAt = new Date(0).toISOString();
    }
  }

  return NextResponse.json({
    ...capabilities,
    authenticated: true,
    user: {
      id: admin.uid,
      fullName: admin.name,
      email: admin.email,
      role: admin.role,
      createdAt,
    },
  });
}
