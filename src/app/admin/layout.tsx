import React from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import AdminShell from '@/components/admin/AdminShell';
import { AdminAuthError, getServerMode, requireAdmin } from '@/lib/server-auth';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const pathname = requestHeaders.get('x-novaro-pathname') || '/admin';

  const isAuthRoute = pathname === '/admin/login' || pathname === '/admin/signup';
  if (isAuthRoute) {
    return <>{children}</>;
  }

  if (getServerMode() !== 'cloud') {
    return <AdminShell>{children}</AdminShell>;
  }

  let isAuthorized = false;
  try {
    await requireAdmin();
    isAuthorized = true;
  } catch (error) {
    if (!(error instanceof AdminAuthError)) throw error;
  }

  if (!isAuthorized) {
    const next = pathname.startsWith('/admin') ? pathname : '/admin';
    redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  }

  return <AdminShell>{children}</AdminShell>;
}
