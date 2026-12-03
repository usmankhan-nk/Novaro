import { DEFAULT_HERO_CONFIG } from '@/config/hero';
import { DEFAULT_STORE_CONFIG, withStoreDefaults } from '@/config/store';
import { Category } from '@/types/category';
import { HeroConfig } from '@/types/hero';
import { WebsiteOrder } from '@/types/order';
import { Product } from '@/types/product';
import { StoreSettings } from '@/types/settings';

export type ClientDataMode = 'local' | 'cloud';

export interface AppData {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  orders: WebsiteOrder[];
  hero: HeroConfig;
  updatedAt: string;
}

let dataMode: ClientDataMode = 'local';

let state: AppData = {
  products: [],
  categories: [],
  settings: DEFAULT_STORE_CONFIG,
  orders: [],
  hero: DEFAULT_HERO_CONFIG,
  updatedAt: '1970-01-01T00:00:00.000Z',
};

const listeners = new Set<() => void>();

function stableSerialize(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableSerialize(record[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export function getDataMode(): ClientDataMode {
  return dataMode;
}

export function setDataMode(mode: ClientDataMode): void {
  dataMode = mode;
}

export function getAppData(): AppData {
  return state;
}

export function setAppData(patch: Partial<AppData>): void {
  const next = { ...state, ...patch };
  const currentComparable = { ...state } as Partial<AppData>;
  const nextComparable = { ...next } as Partial<AppData>;
  delete currentComparable.updatedAt;
  delete nextComparable.updatedAt;

  if (stableSerialize(currentComparable) === stableSerialize(nextComparable)) return;

  state = next;
  notifyDataListeners();
}

export function subscribeData(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyDataListeners(): void {
  listeners.forEach((listener) => listener());
}

const hydrationRequests = new Map<string, Promise<boolean>>();

export async function hydrateData(admin: boolean): Promise<boolean> {
  if (dataMode !== 'cloud') return false;

  const url = admin ? '/api/store/admin' : '/api/store/public';
  const pending = hydrationRequests.get(url);
  if (pending) return pending;

  const request = (async () => {
    const response = await fetch(url, { cache: 'no-store', credentials: 'same-origin' });
    if (!response.ok) return false;

    const snapshot = (await response.json().catch(() => null)) as Partial<AppData> | null;
    if (!snapshot) return false;

    setAppData({ ...snapshot, settings: withStoreDefaults(snapshot.settings) });
    return true;
  })();

  hydrationRequests.set(url, request);
  try {
    return await request;
  } finally {
    hydrationRequests.delete(url);
  }
}

export async function apiRequest<T>(
  url: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: {
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init.headers || {}),
    },
  });

  const payload = (await response.json().catch(() => null)) as T | { error?: string } | null;
  if (!response.ok) {
    const message = payload && typeof payload === 'object' && 'error' in payload
      ? payload.error || 'Request failed.'
      : 'Request failed.';
    throw new Error(message);
  }

  return payload as T;
}
