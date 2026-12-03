import { NextResponse, type NextRequest } from 'next/server';
import { verifyWebhookSignature, verifyWebhookToken } from '@/app/api/_lib/webhook';
import { getServerDataMode, isMetaWebhookConfigured } from '@/lib/env';
import { saveMessage } from '@/lib/firebase/repositories';
import { extractInstagramMessages } from '@/lib/meta-webhook';
import { ServerStore } from '@/lib/server-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!isMetaWebhookConfigured()) {
    return new NextResponse('Webhook not configured', { status: 503 });
  }

  const params = request.nextUrl.searchParams;
  const challenge = verifyWebhookToken({
    mode: params.get('hub.mode'),
    token: params.get('hub.verify_token'),
    challenge: params.get('hub.challenge'),
  });

  return challenge !== null
    ? new NextResponse(challenge, { status: 200 })
    : new NextResponse('Forbidden', { status: 403 });
}

export async function POST(request: NextRequest) {
  if (!isMetaWebhookConfigured()) {
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 });
  }

  const rawBody = await request.text();
  if (!verifyWebhookSignature(rawBody, request.headers.get('x-hub-signature-256'))) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const messages = extractInstagramMessages(payload);
  const mode = getServerDataMode();

  try {
    if (mode === 'cloud') {
      for (const message of messages) {
        await saveMessage(message);
      }
    } else if (mode === 'local-dev') {
      for (const message of messages) {
        await ServerStore.appendIncomingMessage(message);
      }
    } else {
      return NextResponse.json({ error: 'Server store is not configured' }, { status: 503 });
    }
  } catch {
    return NextResponse.json({ error: 'Could not store messages' }, { status: 500 });
  }

  return NextResponse.json({ received: messages.length });
}
