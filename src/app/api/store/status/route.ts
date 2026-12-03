import { NextResponse } from 'next/server';
import { getServerCapabilities, isMetaEnabled } from '@/app/api/_lib/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET() {
  const capabilities = getServerCapabilities();
  return NextResponse.json({
    ...capabilities,
    serverStoreEnabled: capabilities.dataMode === 'cloud',
    metaWebhooksEnabled: isMetaEnabled(),
  });
}
