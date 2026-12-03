import { DEFAULT_STORE_CONFIG, withStoreDefaults } from '@/config/store';
import { apiRequest, getAppData, setAppData, subscribeData } from '@/lib/data/store';
import { StoreSettings } from '@/types/settings';
import { isCloudPersistence, notifyCloudUpdate, StorageService } from './storage-service';

const SETTINGS_STORAGE_KEY = 'novaro_store_settings';
const SETTINGS_UPDATED_EVENT = 'novaro-settings-updated';

function mergeWithDefaults(partial: Partial<StoreSettings> | null | undefined): StoreSettings {
  return withStoreDefaults(partial);
}

export const SettingsService = {
  getSettings(): StoreSettings {
    if (isCloudPersistence()) return mergeWithDefaults(getAppData().settings);

    const stored = StorageService.getItem<Partial<StoreSettings> | null>(SETTINGS_STORAGE_KEY, null);
    if (!stored) {
      StorageService.setItem(SETTINGS_STORAGE_KEY, DEFAULT_STORE_CONFIG);
      return DEFAULT_STORE_CONFIG;
    }
    const merged = mergeWithDefaults(stored);
    if (JSON.stringify(stored) !== JSON.stringify(merged)) {
      StorageService.setItem(SETTINGS_STORAGE_KEY, merged);
    }
    return merged;
  },

  async updateSettings(updates: Partial<StoreSettings>): Promise<StoreSettings> {
    const current = this.getSettings();
    const updated: StoreSettings = mergeWithDefaults({ ...current, ...updates });

    if (isCloudPersistence()) {
      const saved = await apiRequest<StoreSettings>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(updated),
      });
      setAppData({ settings: saved });
      return saved;
    }

    StorageService.setItem(SETTINGS_STORAGE_KEY, updated);
    this.notifyUpdate();
    return updated;
  },

  async resetToDefaults(): Promise<StoreSettings> {
    if (isCloudPersistence()) {
      throw new Error('Resetting store settings is disabled in cloud mode. Use the migration utility.');
    }
    StorageService.setItem(SETTINGS_STORAGE_KEY, DEFAULT_STORE_CONFIG);
    this.notifyUpdate();
    return DEFAULT_STORE_CONFIG;
  },

  notifyUpdate(): void {
    if (isCloudPersistence()) {
      notifyCloudUpdate();
      return;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SETTINGS_UPDATED_EVENT));
    }
  },

  subscribe(callback: (settings: StoreSettings) => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handler = () => callback(this.getSettings());
    window.addEventListener(SETTINGS_UPDATED_EVENT, handler);
    window.addEventListener('storage', handler);
    const unsubscribeData = subscribeData(handler);
    return () => {
      window.removeEventListener(SETTINGS_UPDATED_EVENT, handler);
      window.removeEventListener('storage', handler);
      unsubscribeData();
    };
  },
};
