import { NextResponse } from 'next/server';
import { AdminAuthError } from '@/lib/server-auth';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function errorResponse(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function authErrorResponse(error: unknown): NextResponse {
  if (error instanceof AdminAuthError) {
    return errorResponse(error.message, error.status);
  }
  return errorResponse('Unable to complete the request.', 500);
}

export function errorMessage(error: unknown, fallback: string): string {
  console.error('[novaro-api]', error instanceof Error ? error.stack || error.message : error);
  return fallback;
}
