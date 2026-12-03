import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DEFAULT_STORE_CONFIG, withStoreDefaults } from '@/config/store';
import { INITIAL_CATEGORIES } from '@/data/categories';
import { INITIAL_PRODUCTS } from '@/data/products';
import { IncomingPlatformMessage, StoreSnapshot } from '@/types/server-store';
import { WebsiteOrder } from '@/types/order';

const STORE_DIRECTORY = path.join(process.cwd(), '.data');
const STORE_FILE = path.join(STORE_DIRECTORY, 'novaro-store.json');
const MAX_MESSAGES = 500;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createSeededSnapshot(): StoreSnapshot {
  return {
    products: clone(INITIAL_PRODUCTS),
    categories: clone(INITIAL_CATEGORIES),
    settings: clone(DEFAULT_STORE_CONFIG),
    orders: [],
    messages: [],
    updatedAt: new Date().toISOString(),
  };
}

function timestampOf(value: unknown): number {
  if (typeof value !== 'string') return 0;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function sortOrders(orders: WebsiteOrder[]): WebsiteOrder[] {
  return [...orders].sort((left, right) => timestampOf(right.createdAt) - timestampOf(left.createdAt));
}

function sortMessages(messages: IncomingPlatformMessage[]): IncomingPlatformMessage[] {
  return [...messages].sort((left, right) => timestampOf(right.receivedAt) - timestampOf(left.receivedAt));
}

function normalizeSnapshot(value: unknown): StoreSnapshot {
  const seeded = createSeededSnapshot();
  if (!isRecord(value)) return seeded;

  return {
    products: Array.isArray(value.products) ? (value.products as StoreSnapshot['products']) : seeded.products,
    categories: Array.isArray(value.categories) ? (value.categories as StoreSnapshot['categories']) : seeded.categories,
    settings: isRecord(value.settings)
      ? withStoreDefaults(value.settings as Partial<StoreSnapshot['settings']>)
      : seeded.settings,
    orders: Array.isArray(value.orders) ? sortOrders(value.orders as StoreSnapshot['orders']) : [],
    messages: Array.isArray(value.messages)
      ? sortMessages(value.messages as StoreSnapshot['messages']).slice(0, MAX_MESSAGES)
      : [],
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : seeded.updatedAt,
  };
}

async function writeSnapshotUnlocked(snapshot: StoreSnapshot): Promise<void> {
  await mkdir(STORE_DIRECTORY, { recursive: true });
  const temporaryFile = path.join(
    STORE_DIRECTORY,
    `.novaro-store.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
  );

  try {
    await writeFile(temporaryFile, JSON.stringify(snapshot, null, 2), 'utf8');
    await rename(temporaryFile, STORE_FILE);
  } catch (error) {
    await unlink(temporaryFile).catch(() => undefined);
    throw error;
  }
}

async function readSnapshotUnlocked(): Promise<StoreSnapshot> {
  try {
    const contents = await readFile(STORE_FILE, 'utf8');
    const parsed: unknown = JSON.parse(contents);
    const snapshot = normalizeSnapshot(parsed);
    const storedSettings = isRecord(parsed) && isRecord(parsed.settings) ? parsed.settings : null;
    if (storedSettings && JSON.stringify(storedSettings) !== JSON.stringify(snapshot.settings)) {
      await writeSnapshotUnlocked(snapshot);
    }
    return snapshot;
  } catch (error) {
    const snapshot = createSeededSnapshot();
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      await writeSnapshotUnlocked(snapshot);
    }
    return snapshot;
  }
}

let writeQueue: Promise<unknown> = Promise.resolve();

function withStoreQueue<T>(task: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(task, task);
  writeQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

function isEnabled(): boolean {
  return process.env.NOVARO_SERVER_STORE === '1';
}

const disabledSnapshot = createSeededSnapshot();

export const ServerStore = {
  isEnabled,

  getSnapshot(): Promise<StoreSnapshot> {
    if (!isEnabled()) return Promise.resolve(clone(disabledSnapshot));
    return withStoreQueue(() => readSnapshotUnlocked());
  },

  writeSnapshot(
    partial: Partial<StoreSnapshot>,
    options?: { preserveOrders?: boolean }
  ): Promise<StoreSnapshot> {
    if (!isEnabled()) return Promise.resolve(clone(disabledSnapshot));

    return withStoreQueue(async () => {
      const current = await readSnapshotUnlocked();
      const incomingOrders = Array.isArray(partial.orders) ? sortOrders(partial.orders) : null;
      let orders = current.orders;

      if (incomingOrders) {
        if (options?.preserveOrders) {
          const incomingIds = new Set(incomingOrders.map((order) => order.id));
          orders = [
            ...current.orders.filter((order) => !incomingIds.has(order.id)),
            ...incomingOrders,
          ];
        } else {
          orders = incomingOrders;
        }
      }

      const snapshot: StoreSnapshot = {
        products: Array.isArray(partial.products) ? partial.products : current.products,
        categories: Array.isArray(partial.categories) ? partial.categories : current.categories,
        settings: isRecord(partial.settings)
          ? withStoreDefaults(partial.settings as Partial<StoreSnapshot['settings']>)
          : current.settings,
        orders: sortOrders(orders),
        messages: Array.isArray(partial.messages)
          ? sortMessages(partial.messages).slice(0, MAX_MESSAGES)
          : current.messages,
        updatedAt: new Date().toISOString(),
      };

      await writeSnapshotUnlocked(snapshot);
      return snapshot;
    });
  },

  appendOrder(order: WebsiteOrder): Promise<void> {
    if (!isEnabled()) return Promise.resolve();

    return withStoreQueue(async () => {
      const current = await readSnapshotUnlocked();
      const index = current.orders.findIndex((existing) => existing.id === order.id);
      const orders =
        index === -1
          ? [order, ...current.orders]
          : current.orders.map((existing) => (existing.id === order.id ? order : existing));

      await writeSnapshotUnlocked({
        ...current,
        orders: sortOrders(orders),
        updatedAt: new Date().toISOString(),
      });
    });
  },

  appendIncomingMessage(message: IncomingPlatformMessage): Promise<void> {
    if (!isEnabled()) return Promise.resolve();

    return withStoreQueue(async () => {
      const current = await readSnapshotUnlocked();
      const index = current.messages.findIndex((existing) => existing.id === message.id);
      const messages =
        index === -1
          ? [message, ...current.messages]
          : current.messages.map((existing) => (existing.id === message.id ? message : existing));

      await writeSnapshotUnlocked({
        ...current,
        messages: sortMessages(messages).slice(0, MAX_MESSAGES),
        updatedAt: new Date().toISOString(),
      });
    });
  },

  getIncomingMessages(): Promise<IncomingPlatformMessage[]> {
    if (!isEnabled()) return Promise.resolve([]);
    return withStoreQueue(async () => {
      const snapshot = await readSnapshotUnlocked();
      return sortMessages(snapshot.messages);
    });
  },
};
