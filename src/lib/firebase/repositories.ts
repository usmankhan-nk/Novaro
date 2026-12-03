import { FieldValue } from 'firebase-admin/firestore';
import { DEFAULT_HERO_CONFIG } from '@/config/hero';
import { DEFAULT_STORE_CONFIG, normalizeStoreSettings } from '@/config/store';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { Category } from '@/types/category';
import { HeroConfig } from '@/types/hero';
import { IncomingPlatformMessage, StoreSnapshot } from '@/types/server-store';
import { WebsiteOrder } from '@/types/order';
import { Product } from '@/types/product';
import { StoreSettings } from '@/types/settings';

export const COLLECTIONS = {
  products: 'products',
  categories: 'categories',
  orders: 'orders',
  messages: 'messages',
  store: 'store',
  meta: 'meta',
} as const;

export interface PublicCatalogSnapshot {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  hero: HeroConfig;
  updatedAt: string;
}

export interface AdminCatalogSnapshot extends PublicCatalogSnapshot {
  orders: WebsiteOrder[];
  messages: IncomingPlatformMessage[];
}

function clean<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function requireDb() {
  const db = getAdminFirestore();
  if (!db) throw new Error('Firestore is not configured.');
  return db;
}

function toIso(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toDate' in value) {
    const date = (value as { toDate: () => Date }).toDate();
    return date.toISOString();
  }
  return new Date(0).toISOString();
}

function mapProduct(id: string, data: Record<string, unknown>): Product {
  return {
    ...(data as unknown as Product),
    id,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapCategory(id: string, data: Record<string, unknown>): Category {
  return {
    ...(data as unknown as Category),
    id,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapOrder(id: string, data: Record<string, unknown>): WebsiteOrder {
  return {
    ...(data as unknown as WebsiteOrder),
    id,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

async function resolveStoredSettings(data: Record<string, unknown> | undefined): Promise<StoreSettings> {
  const merged = { ...DEFAULT_STORE_CONFIG, ...((data || {}) as Partial<StoreSettings>) };
  const { settings, changed } = normalizeStoreSettings(merged);
  if (changed) {
    try {
      await saveSettings(settings);
    } catch {
      return settings;
    }
  }
  return settings;
}

export async function getPublicCatalog(): Promise<PublicCatalogSnapshot> {
  const db = requireDb();

  const [productsSnap, categoriesSnap, settingsSnap, heroSnap] = await Promise.all([
    db.collection(COLLECTIONS.products).get(),
    db.collection(COLLECTIONS.categories).get(),
    db.collection(COLLECTIONS.store).doc('settings').get(),
    db.collection(COLLECTIONS.store).doc('hero').get(),
  ]);

  const products = productsSnap.docs
    .map((doc) => mapProduct(doc.id, doc.data() as Record<string, unknown>))
    .filter((product) => product.status === 'active')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const categories = categoriesSnap.docs
    .map((doc) => mapCategory(doc.id, doc.data() as Record<string, unknown>))
    .filter((category) => category.status === 'active')
    .sort((a, b) => a.name.localeCompare(b.name));

  const settings = await resolveStoredSettings(
    settingsSnap.exists ? (settingsSnap.data() as Record<string, unknown>) : undefined
  );

  const hero = heroSnap.exists
    ? ({ ...DEFAULT_HERO_CONFIG, ...(heroSnap.data() as Partial<HeroConfig>) } as HeroConfig)
    : DEFAULT_HERO_CONFIG;

  return {
    products,
    categories,
    settings,
    hero: hero.published ? hero : DEFAULT_HERO_CONFIG,
    updatedAt: new Date().toISOString(),
  };
}

export async function getAdminCatalog(): Promise<AdminCatalogSnapshot> {
  const db = requireDb();
  const [productsSnap, categoriesSnap, settingsSnap, heroSnap, ordersSnap, messagesSnap] = await Promise.all([
    db.collection(COLLECTIONS.products).get(),
    db.collection(COLLECTIONS.categories).get(),
    db.collection(COLLECTIONS.store).doc('settings').get(),
    db.collection(COLLECTIONS.store).doc('hero').get(),
    db.collection(COLLECTIONS.orders).get(),
    db.collection(COLLECTIONS.messages).get(),
  ]);

  const products = productsSnap.docs
    .map((doc) => mapProduct(doc.id, doc.data() as Record<string, unknown>))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const categories = categoriesSnap.docs
    .map((doc) => mapCategory(doc.id, doc.data() as Record<string, unknown>))
    .sort((a, b) => a.name.localeCompare(b.name));

  const settings = await resolveStoredSettings(
    settingsSnap.exists ? (settingsSnap.data() as Record<string, unknown>) : undefined
  );

  const storedHero = heroSnap.exists
    ? ({ ...DEFAULT_HERO_CONFIG, ...(heroSnap.data() as Partial<HeroConfig>) } as HeroConfig)
    : DEFAULT_HERO_CONFIG;

  const orders = ordersSnap.docs
    .map((doc) => mapOrder(doc.id, doc.data() as Record<string, unknown>))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const messages = messagesSnap.docs
    .map((doc) => ({
      ...(doc.data() as unknown as IncomingPlatformMessage),
      id: doc.id,
    }))
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));

  return {
    products,
    categories,
    settings,
    hero: storedHero,
    orders,
    messages,
    updatedAt: new Date().toISOString(),
  };
}

export async function saveProduct(product: Product): Promise<Product> {
  const db = requireDb();
  await db.collection(COLLECTIONS.products).doc(product.id).set(clean(product), { merge: true });
  return product;
}

export async function deleteProduct(id: string): Promise<boolean> {
  const db = requireDb();
  const ref = db.collection(COLLECTIONS.products).doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) return false;
  await ref.delete();
  return true;
}

export async function saveCategory(category: Category): Promise<Category> {
  const db = requireDb();
  await db.collection(COLLECTIONS.categories).doc(category.id).set(clean(category), { merge: true });
  return category;
}

export async function deleteCategory(id: string): Promise<boolean> {
  const db = requireDb();
  const ref = db.collection(COLLECTIONS.categories).doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) return false;
  await ref.delete();
  return true;
}

export async function saveSettings(settings: StoreSettings): Promise<StoreSettings> {
  const db = requireDb();
  await db.collection(COLLECTIONS.store).doc('settings').set(clean(settings), { merge: true });
  return settings;
}

export async function saveHero(hero: HeroConfig): Promise<HeroConfig> {
  const db = requireDb();
  await db.collection(COLLECTIONS.store).doc('hero').set(clean(hero), { merge: true });
  return hero;
}

export class OrderAlreadyExistsError extends Error {
  readonly order: WebsiteOrder;

  constructor(order: WebsiteOrder) {
    super('An order with this ID already exists.');
    this.name = 'OrderAlreadyExistsError';
    this.order = order;
  }
}

function isAlreadyExistsError(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return (
    code === 6 ||
    code === '6' ||
    (error instanceof Error && /already exists/i.test(error.message))
  );
}

export async function createOrder(order: WebsiteOrder): Promise<WebsiteOrder> {
  const db = requireDb();
  const ref = db.collection(COLLECTIONS.orders).doc(order.id);

  try {
    await ref.create(clean(order));
    return order;
  } catch (error) {
    if (!isAlreadyExistsError(error)) throw error;

    const snapshot = await ref.get();
    if (!snapshot.exists) throw error;
    throw new OrderAlreadyExistsError(mapOrder(order.id, snapshot.data() as Record<string, unknown>));
  }
}

export async function updateOrder(
  id: string,
  patch: Partial<Pick<WebsiteOrder, 'status' | 'internalNotes' | 'statusHistory' | 'updatedAt'>>
): Promise<WebsiteOrder | null> {
  const db = requireDb();
  const ref = db.collection(COLLECTIONS.orders).doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) return null;

  await ref.set(
    {
      ...clean(patch),
      updatedAt: patch.updatedAt || new Date().toISOString(),
      syncedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  const updated = await ref.get();
  return mapOrder(id, updated.data() as Record<string, unknown>);
}

export async function saveMessage(message: IncomingPlatformMessage): Promise<IncomingPlatformMessage> {
  const db = requireDb();
  await db.collection(COLLECTIONS.messages).doc(message.id).set(clean(message), { merge: true });
  return message;
}

export async function migrateSnapshot(
  snapshot: Partial<StoreSnapshot>,
  options: { products: boolean; categories: boolean; settings: boolean; orders: boolean; hero: boolean }
): Promise<Record<string, number>> {
  const db = requireDb();
  const counts: Record<string, number> = {};

  const writeItems = async <T extends { id: string }>(
    collectionName: string,
    items: T[] | undefined,
    enabled: boolean
  ) => {
    if (!enabled || !items) return;
    let written = 0;
    for (const item of items) {
      const ref = db.collection(collectionName).doc(item.id);
      const existing = await ref.get();
      if (existing.exists) continue;
      await ref.set(clean(item));
      written += 1;
    }
    counts[collectionName] = written;
  };

  await writeItems(COLLECTIONS.products, snapshot.products as Product[] | undefined, options.products);
  await writeItems(COLLECTIONS.categories, snapshot.categories as Category[] | undefined, options.categories);
  await writeItems(COLLECTIONS.orders, snapshot.orders as WebsiteOrder[] | undefined, options.orders);

  if (options.settings && snapshot.settings) {
    const ref = db.collection(COLLECTIONS.store).doc('settings');
    const existing = await ref.get();
    if (!existing.exists) {
      await ref.set(clean(snapshot.settings));
      counts.settings = 1;
    } else {
      counts.settings = 0;
    }
  }

  if (options.hero) {
    const ref = db.collection(COLLECTIONS.store).doc('hero');
    const existing = await ref.get();
    if (!existing.exists) {
      await ref.set(clean(DEFAULT_HERO_CONFIG));
      counts.hero = 1;
    } else {
      counts.hero = 0;
    }
  }

  await db.collection(COLLECTIONS.meta).doc('migration').set(
    {
      lastRunAt: FieldValue.serverTimestamp(),
      counts,
    },
    { merge: true }
  );

  return counts;
}
