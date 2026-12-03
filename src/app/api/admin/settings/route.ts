import { NextResponse } from 'next/server';
import { authErrorResponse, errorMessage } from '@/app/api/_lib/responses';
import { cloudUnavailableResponse, isCloudMode } from '@/app/api/_lib/server';
import { mergeStoreSettings } from '@/app/api/_lib/validation';
import { saveSettings } from '@/lib/firebase/repositories';
import { requireAdmin } from '@/lib/server-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) return cloudUnavailableResponse();

  const body: unknown = await request.json().catch(() => null);
  const settings = mergeStoreSettings(body);
  if (!settings) {
    return NextResponse.json({ error: 'Invalid store settings payload.' }, { status: 400 });
  }

  try {
    await saveSettings(settings);
    return NextResponse.json(settings);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to save store settings.') }, { status: 500 });
  }
}
