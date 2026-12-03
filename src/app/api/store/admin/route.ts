import { NextResponse } from 'next/server';
import { authErrorResponse, errorMessage } from '@/app/api/_lib/responses';
import { cloudUnavailableResponse, isCloudMode } from '@/app/api/_lib/server';
import { parseStoreAdminPatch } from '@/app/api/_lib/validation';
import {
  getAdminCatalog,
  saveCategory,
  saveHero,
  saveProduct,
  saveSettings,
} from '@/lib/firebase/repositories';
import { requireAdmin } from '@/lib/server-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) {
    return cloudUnavailableResponse();
  }

  try {
    return NextResponse.json(await getAdminCatalog());
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to load the admin catalog.') }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) {
    return cloudUnavailableResponse();
  }

  const body: unknown = await request.json().catch(() => null);
  const patch = parseStoreAdminPatch(body);
  if (!patch) {
    return NextResponse.json({ error: 'Invalid store snapshot payload.' }, { status: 400 });
  }

  try {
    if (patch.settings) await saveSettings(patch.settings);
    if (patch.hero) await saveHero(patch.hero);
    for (const product of patch.products ?? []) await saveProduct(product);
    for (const category of patch.categories ?? []) await saveCategory(category);
    return NextResponse.json(await getAdminCatalog());
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to save the store snapshot.') }, { status: 500 });
  }
}
