export const SESSION_COOKIE = 'novaro_admin_server_session';

export function hasSessionCookie(value: string | undefined | null): value is string {
  return typeof value === 'string' && value.length > 10;
}

export function isSecureRequest(request: Request): boolean {
  const forwarded = request.headers.get('x-forwarded-proto');
  if (forwarded) {
    return forwarded.split(',')[0].trim().toLowerCase() === 'https';
  }

  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return process.env.NODE_ENV === 'production';
  }
}
