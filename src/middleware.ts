import { NextResponse, type NextRequest } from 'next/server';
import { getServerDataMode } from '@/lib/env';
import { hasSessionCookie, SESSION_COOKIE } from '@/lib/session-cookie';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-novaro-pathname', pathname);

  if (getServerDataMode() !== 'cloud') {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  if (pathname === '/admin/login' || pathname === '/admin/signup') {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  if (hasSessionCookie(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const loginUrl = new URL('/admin/login', request.url);
  loginUrl.searchParams.set('next', `${pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
};
