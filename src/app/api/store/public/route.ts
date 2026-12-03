import { NextResponse } from 'next/server';
import { cloudUnavailableResponse, isCloudMode } from '@/app/api/_lib/server';
import { errorMessage } from '@/app/api/_lib/responses';
import { getPublicCatalog } from '@/lib/firebase/repositories';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isCloudMode()) {
    return cloudUnavailableResponse();
  }

  try {
    return NextResponse.json(await getPublicCatalog());
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to load the public catalog.') }, { status: 500 });
  }
}
