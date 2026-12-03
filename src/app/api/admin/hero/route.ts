import { NextResponse } from 'next/server';
import { authErrorResponse, errorMessage } from '@/app/api/_lib/responses';
import { cloudUnavailableResponse, isCloudMode } from '@/app/api/_lib/server';
import { parseHeroInput } from '@/app/api/_lib/validation';
import { DEFAULT_HERO_CONFIG } from '@/config/hero';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { COLLECTIONS, saveHero } from '@/lib/firebase/repositories';
import { requireAdmin } from '@/lib/server-auth';
import { HeroConfig } from '@/types/hero';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function toIso(value: unknown, fallback: string): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toDate' in value) {
    const date = (value as { toDate: () => Date }).toDate();
    if (date instanceof Date && !Number.isNaN(date.getTime())) return date.toISOString();
  }
  return fallback;
}

export async function GET() {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) return cloudUnavailableResponse();

  try {
    const db = getAdminFirestore();
    if (!db) return cloudUnavailableResponse();

    const snapshot = await db.collection(COLLECTIONS.store).doc('hero').get();
    if (!snapshot.exists) return NextResponse.json(DEFAULT_HERO_CONFIG);

    const stored = (snapshot.data() ?? {}) as Partial<HeroConfig>;
    const hero: HeroConfig = {
      ...DEFAULT_HERO_CONFIG,
      ...stored,
      updatedAt: toIso(stored.updatedAt, DEFAULT_HERO_CONFIG.updatedAt),
    };

    return NextResponse.json(hero);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to load the hero configuration.') }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) return cloudUnavailableResponse();

  const body: unknown = await request.json().catch(() => null);
  const parsed = parseHeroInput(body);
  if (!parsed) {
    return NextResponse.json({ error: 'Invalid hero configuration payload.' }, { status: 400 });
  }

  const hero: HeroConfig = { ...parsed, updatedAt: new Date().toISOString() };
  try {
    await saveHero(hero);
    return NextResponse.json(hero);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to save the hero configuration.') }, { status: 500 });
  }
}
