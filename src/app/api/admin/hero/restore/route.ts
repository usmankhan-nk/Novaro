import { NextResponse } from 'next/server';
import { authErrorResponse, errorMessage } from '@/app/api/_lib/responses';
import { cloudUnavailableResponse, isCloudMode } from '@/app/api/_lib/server';
import { DEFAULT_HERO_CONFIG } from '@/config/hero';
import { saveHero } from '@/lib/firebase/repositories';
import { requireAdmin } from '@/lib/server-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) return cloudUnavailableResponse();

  try {
    await saveHero(DEFAULT_HERO_CONFIG);
    return NextResponse.json(DEFAULT_HERO_CONFIG);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to restore the hero configuration.') }, { status: 500 });
  }
}
