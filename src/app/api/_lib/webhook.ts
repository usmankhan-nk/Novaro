import { createHmac, timingSafeEqual } from 'node:crypto';

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyWebhookToken(params: {
  mode?: string | null;
  token?: string | null;
  challenge?: string | null;
}): string | null {
  const configured = process.env.NOVARO_META_WEBHOOK_VERIFY_TOKEN?.trim();
  if (!configured || params.mode !== 'subscribe' || !params.token) return null;
  if (!safeEqual(params.token.trim(), configured)) return null;
  return params.challenge ?? null;
}

export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.NOVARO_META_APP_SECRET?.trim();
  if (!secret || !signatureHeader) return false;

  const match = /^sha256=([0-9a-fA-F]{64})$/.exec(signatureHeader.trim());
  if (!match) return false;

  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqual(expected, match[1].toLowerCase());
}
