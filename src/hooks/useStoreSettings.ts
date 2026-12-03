'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import { DEFAULT_STORE_CONFIG } from '@/config/store';
import { StoreSettings } from '@/types/settings';
import { SettingsService } from '@/services/settings-service';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useStoreSettings() {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_CONFIG);

  useIsomorphicLayoutEffect(() => {
    setSettings(SettingsService.getSettings());
    const unsub = SettingsService.subscribe((next) => setSettings(next));
    return () => unsub();
  }, []);

  return settings;
}
