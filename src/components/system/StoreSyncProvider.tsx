'use client';

import { useCallback, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { hydrateData } from '@/lib/data/store';

export default function StoreSyncProvider() {
  const { isAuthenticated, isLoading, dataMode } = useAuth();
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith('/admin');
  const authRef = useRef(isAuthenticated);
  const loadingRef = useRef(isLoading);

  authRef.current = isAuthenticated;
  loadingRef.current = isLoading;

  const loadSnapshot = useCallback(async () => {
    if (dataMode !== 'cloud' || loadingRef.current) return;
    try {
      await hydrateData(authRef.current);
    } catch {
      return;
    }
  }, [dataMode]);

  useEffect(() => {
    if (dataMode !== 'cloud' || isLoading) return;

    void loadSnapshot();

    const refresh = () => {
      if (
        dataMode !== 'cloud' ||
        loadingRef.current ||
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      void loadSnapshot();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refresh();
    };

    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisibilityChange);
    const interval = isAdminRoute
      ? window.setInterval(refresh, 30000)
      : null;

    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (interval !== null) window.clearInterval(interval);
    };
  }, [dataMode, isAdminRoute, isAuthenticated, isLoading, loadSnapshot]);

  return null;
}
