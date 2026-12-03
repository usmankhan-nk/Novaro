/**
 * Storage Service: Safe browser persistence with localStorage and IndexedDB
 * Handles SSR safety and provides unified storage abstractions for future Firebase/Supabase integration.
 */

import { getDataMode, notifyDataListeners } from '@/lib/data/store';

const DB_NAME = 'novaro_local_db';
const DB_VERSION = 1;
const IMAGE_STORE_NAME = 'product_images';

// Open IndexedDB instance safely
function openIndexedDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(IMAGE_STORE_NAME)) {
          db.createObjectStore(IMAGE_STORE_NAME, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        console.warn('IndexedDB failed to open, falling back to localStorage');
        resolve(null);
      };
    } catch (e) {
      console.warn('IndexedDB exception', e);
      resolve(null);
    }
  });
}

export const StorageService = {
  // LocalStorage Helpers
  getItem<T>(key: string, defaultValue: T): T {
    if (typeof window === 'undefined') return defaultValue;
    try {
      const item = window.localStorage.getItem(key);
      if (!item) return defaultValue;
      return JSON.parse(item) as T;
    } catch (error) {
      console.error(`Error reading ${key} from localStorage`, error);
      return defaultValue;
    }
  },

  setItem<T>(key: string, value: T): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      // Dispatch custom event for reactive tabs & components
      window.dispatchEvent(new CustomEvent(`novaro-storage-${key}`, { detail: value }));
    } catch (error) {
      console.error(`Error writing ${key} to localStorage`, error);
    }
  },

  removeItem(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
      window.dispatchEvent(new CustomEvent(`novaro-storage-${key}`, { detail: null }));
    } catch (error) {
      console.error(`Error removing ${key} from localStorage`, error);
    }
  },

  // IndexedDB image storage for large files (data URLs)
  async saveImageBlob(id: string, dataUrl: string): Promise<string> {
    const db = await openIndexedDB();
    if (!db) {
      // Return dataUrl directly if IndexedDB is unavailable
      return dataUrl;
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IMAGE_STORE_NAME, 'readwrite');
        const store = tx.objectStore(IMAGE_STORE_NAME);
        store.put({ id, dataUrl, timestamp: Date.now() });

        tx.oncomplete = () => resolve(id);
        tx.onerror = () => resolve(dataUrl);
      } catch {
        resolve(dataUrl);
      }
    });
  },

  async getImageBlob(id: string): Promise<string | null> {
    const db = await openIndexedDB();
    if (!db) return null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IMAGE_STORE_NAME, 'readonly');
        const store = tx.objectStore(IMAGE_STORE_NAME);
        const req = store.get(id);

        req.onsuccess = () => {
          if (req.result && req.result.dataUrl) {
            resolve(req.result.dataUrl);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  },
};

export interface CloudImageResult {
  secureUrl: string;
  publicId: string;
  width: number | null;
  height: number | null;
  format: string | null;
  bytes: number;
}

export function isCloudPersistence(): boolean {
  return getDataMode() === 'cloud';
}

export function notifyCloudUpdate(): void {
  if (getDataMode() !== 'cloud') return;
  notifyDataListeners();
}

export function uploadCloudImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<CloudImageResult> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);

    const request = new XMLHttpRequest();
    request.open('POST', '/api/uploads/image', true);
    request.withCredentials = true;
    request.responseType = 'text';

    request.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      onProgress?.(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    };

    request.onload = () => {
      let payload: Record<string, unknown> | null = null;
      try {
        const parsed: unknown = JSON.parse(request.responseText);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          payload = parsed as Record<string, unknown>;
        }
      } catch {
        payload = null;
      }

      if (request.status < 200 || request.status >= 300) {
        const message = typeof payload?.error === 'string' ? payload.error : 'Image upload failed.';
        reject(new Error(message));
        return;
      }

      const secureUrl = payload?.secureUrl;
      if (typeof secureUrl !== 'string' || secureUrl.length === 0) {
        reject(new Error('The upload response did not include an image URL.'));
        return;
      }

      onProgress?.(100);
      resolve({
        secureUrl,
        publicId: typeof payload?.publicId === 'string' ? payload.publicId : '',
        width: typeof payload?.width === 'number' ? payload.width : null,
        height: typeof payload?.height === 'number' ? payload.height : null,
        format: typeof payload?.format === 'string' ? payload.format : null,
        bytes: typeof payload?.bytes === 'number' ? payload.bytes : 0,
      });
    };

    request.onerror = () => reject(new Error('Network error while uploading the image.'));
    request.onabort = () => reject(new Error('Image upload was cancelled.'));
    request.send(form);
  });
}
