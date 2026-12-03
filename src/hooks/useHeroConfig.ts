'use client';

import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_HERO_CONFIG } from '@/config/hero';
import { getAppData, getDataMode, hydrateData, subscribeData } from '@/lib/data/store';
import { HeroConfig } from '@/types/hero';

export function useHeroConfig() {
  const [config, setConfig] = useState<HeroConfig>(() => getAppData().hero ?? DEFAULT_HERO_CONFIG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const syncFromStore = useCallback(() => {
    setConfig(getAppData().hero ?? DEFAULT_HERO_CONFIG);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (getDataMode() === 'cloud') {
        await hydrateData(false);
      }
      syncFromStore();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hero configuration.');
      syncFromStore();
    } finally {
      setLoading(false);
    }
  }, [syncFromStore]);

  useEffect(() => {
    const unsubscribe = subscribeData(syncFromStore);
    void refresh();
    return () => unsubscribe();
  }, [refresh, syncFromStore]);

  return { config, loading, error, refresh };
}
