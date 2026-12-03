import { NextResponse } from 'next/server';
import { authErrorResponse, errorMessage } from '@/app/api/_lib/responses';
import { cloudUnavailableResponse, isCloudMode } from '@/app/api/_lib/server';
import {
  buildCategory,
  buildProduct,
  isRecord,
  mergeStoreSettings,
  parseCategoryInput,
  parseProductInput,
} from '@/app/api/_lib/validation';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { COLLECTIONS, migrateSnapshot } from '@/lib/firebase/repositories';
import { requireAdmin } from '@/lib/server-auth';
import { WebsiteOrder } from '@/types/order';
import { StoreSettings } from '@/types/settings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function toIso(value: unknown, fallback: string | null = null): string | null {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toDate' in value) {
    const date = (value as { toDate: () => Date }).toDate();
    if (date instanceof Date && !Number.isNaN(date.getTime())) return date.toISOString();
  }
  return fallback;
}

function parseOptions(value: unknown): {
  products: boolean;
  categories: boolean;
  settings: boolean;
  orders: boolean;
  hero: boolean;
} | null {
  const defaults = { products: true, categories: true, settings: true, orders: true, hero: true };
  if (value === undefined) return defaults;
  if (!isRecord(value)) return null;

  for (const key of Object.keys(defaults) as Array<keyof typeof defaults>) {
    if (key in value && typeof value[key] !== 'boolean') return null;
  }

  return {
    products: typeof value.products === 'boolean' ? value.products : defaults.products,
    categories: typeof value.categories === 'boolean' ? value.categories : defaults.categories,
    settings: typeof value.settings === 'boolean' ? value.settings : defaults.settings,
    orders: typeof value.orders === 'boolean' ? value.orders : defaults.orders,
    hero: typeof value.hero === 'boolean' ? value.hero : defaults.hero,
  };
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

    const snapshot = await db.collection(COLLECTIONS.meta).doc('migration').get();
    if (!snapshot.exists) {
      return NextResponse.json({ lastRunAt: null, counts: {} });
    }

    const data = snapshot.data() ?? {};
    const rawCounts = data.counts;
    const counts: Record<string, number> = {};
    if (isRecord(rawCounts)) {
      for (const [key, value] of Object.entries(rawCounts)) {
        if (typeof value === 'number' && Number.isFinite(value)) counts[key] = value;
      }
    }

    return NextResponse.json({ lastRunAt: toIso(data.lastRunAt), counts });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to read migration status.') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) return cloudUnavailableResponse();

  const body: unknown = await request.json().catch(() => null);
  if (!isRecord(body)) {
    return NextResponse.json({ error: 'Invalid migration payload.' }, { status: 400 });
  }

  const options = parseOptions(body.options);
  if (!options) {
    return NextResponse.json({ error: 'Invalid migration options.' }, { status: 400 });
  }

  const now = new Date().toISOString();
  const snapshot: {
    products?: ReturnType<typeof buildProduct>[];
    categories?: ReturnType<typeof buildCategory>[];
    settings?: StoreSettings;
    orders?: WebsiteOrder[];
  } = {};

  if ('products' in body) {
    if (!Array.isArray(body.products)) {
      return NextResponse.json({ error: 'Products must be an array.' }, { status: 400 });
    }
    const products = [];
    for (const entry of body.products) {
      const parsed = parseProductInput(entry);
      if (!parsed || !parsed.id) {
        return NextResponse.json({ error: 'Invalid product in migration payload.' }, { status: 400 });
      }
      products.push(buildProduct(parsed, parsed.id, now));
    }
    snapshot.products = products;
  }

  if ('categories' in body) {
    if (!Array.isArray(body.categories)) {
      return NextResponse.json({ error: 'Categories must be an array.' }, { status: 400 });
    }
    const categories = [];
    for (const entry of body.categories) {
      const parsed = parseCategoryInput(entry);
      if (!parsed || !parsed.id) {
        return NextResponse.json({ error: 'Invalid category in migration payload.' }, { status: 400 });
      }
      categories.push(buildCategory(parsed, parsed.id, now));
    }
    snapshot.categories = categories;
  }

  if ('settings' in body) {
    const settings = mergeStoreSettings(body.settings);
    if (!settings) {
      return NextResponse.json({ error: 'Invalid settings in migration payload.' }, { status: 400 });
    }
    snapshot.settings = settings;
  }

  if ('orders' in body) {
    if (!Array.isArray(body.orders)) {
      return NextResponse.json({ error: 'Orders must be an array.' }, { status: 400 });
    }
    const orders: WebsiteOrder[] = [];
    for (const entry of body.orders) {
      if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id.trim()) {
        return NextResponse.json({ error: 'Invalid order in migration payload.' }, { status: 400 });
      }
      orders.push({ ...(entry as unknown as WebsiteOrder), id: entry.id.trim() });
    }
    snapshot.orders = orders;
  }

  try {
    const counts = await migrateSnapshot(snapshot, options);
    return NextResponse.json({ success: true, counts });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to migrate the snapshot.') }, { status: 500 });
  }
}
