'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import AdminNavbar from '@/components/admin/AdminNavbar';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/context/AuthContext';

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isAdmin, isLoading, sessionCheckFailed } = useAuth();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const isRedirecting = useRef(false);

  useEffect(() => {
    if (isRedirecting.current) return;
    if (!isLoading && !sessionCheckFailed && (!isAuthenticated || !isAdmin)) {
      isRedirecting.current = true;
      router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthenticated, isAdmin, isLoading, pathname, router, sessionCheckFailed]);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  const openMobile = useCallback(() => setIsMobileOpen(true), []);
  const closeMobile = useCallback(() => setIsMobileOpen(false), []);

  if (isLoading || (!sessionCheckFailed && (!isAuthenticated || !isAdmin))) {
    return (
      <div className="min-h-screen bg-novaro-black flex flex-col items-center justify-center text-white space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-white border-t-transparent animate-spin" />
        <span className="text-xs uppercase font-mono tracking-widest text-novaro-silver">
          Verifying Admin Credentials...
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-novaro-black flex">
      <AdminSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((value) => !value)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={closeMobile}
      />

      <div
        className={`flex-1 flex flex-col min-h-screen min-w-0 transition-all duration-300 ${
          isCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <AdminNavbar
          onOpenMobile={openMobile}
          isCollapsed={isCollapsed}
        />

        <main className="flex-1 min-w-0 pt-20 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
