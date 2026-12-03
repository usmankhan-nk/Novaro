import { safeEqual } from '@/lib/server-auth';
import { ServerStore } from '@/lib/server-store';
import type { IncomingPlatformMessage } from '@/types/server-store';

type RecordValue = Record<string, unknown>;

function asRecord(value: unknown): RecordValue | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as RecordValue;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function scalarString(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function firstScalar(source: RecordValue | null, keys: string[]): string {
  if (!source) return '';
  for (const key of keys) {
    const value = scalarString(source[key]);
    if (value) return value;
  }
  return '';
}

function configuredToken(): string {
  return process.env.NOVARO_META_WEBHOOK_VERIFY_TOKEN?.trim() || '';
}

function configuredSecret(): string {
  return process.env.NOVARO_META_APP_SECRET?.trim() || '';
}

export function isMetaWebhookConfigured(): boolean {
  return Boolean(configuredToken() && configuredSecret() && ServerStore.isEnabled());
}

export async function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null
): Promise<boolean> {
  const secret = configuredSecret();
  if (!secret || !ServerStore.isEnabled() || !signatureHeader) return false;

  const match = /^sha256=([0-9a-fA-F]{64})$/.exec(signatureHeader.trim());
  if (!match) return false;

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody));
    const expected = Array.from(new Uint8Array(signature))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
    return safeEqual(expected, match[1].toLowerCase());
  } catch {
    return false;
  }
}

export function verifyWebhookToken(params: {
  mode?: string | null;
  token?: string | null;
  challenge?: string | null;
}): string | null {
  const token = configuredToken();
  if (!token || params.mode !== 'subscribe' || !params.token) return null;
  if (!safeEqual(params.token.trim(), token)) return null;
  return params.challenge ?? null;
}

function toIsoFromUnixSeconds(value: unknown): string {
  const numeric = Number(value);
  const milliseconds = Number.isFinite(numeric) && numeric > 0 ? numeric * 1000 : Date.now();
  const date = new Date(milliseconds);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function toIsoFromEventTimestamp(value: unknown): string {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return new Date().toISOString();
  const milliseconds = numeric > 1e12 ? numeric : numeric * 1000;
  const date = new Date(milliseconds);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function whatsAppText(message: RecordValue): string {
  const text = asRecord(message.text);
  const body = firstScalar(text, ['body']);
  if (body) return body;

  const interactive = asRecord(message.interactive);
  const buttonReply = firstScalar(asRecord(interactive?.button_reply), ['title', 'id']);
  if (buttonReply) return buttonReply;
  const listReply = asRecord(interactive?.list_reply);
  const listText = firstScalar(listReply, ['title', 'description', 'id']);
  if (listText) return listText;

  const button = firstScalar(asRecord(message.button), ['text', 'payload', 'id']);
  if (button) return button;

  const order = asRecord(message.order);
  if (order) {
    const items = asArray(order.product_items)
      .map((entry) => {
        const item = asRecord(entry);
        if (!item) return '';
        const name = firstScalar(item, ['name', 'product_name', 'title', 'sku', 'id']);
        const quantity = firstScalar(item, ['quantity', 'qty']);
        return name ? `${name}${quantity ? ` x${quantity}` : ''}` : '';
      })
      .filter(Boolean);
    if (items.length) return `Order: ${items.join(', ')}`;
    const orderText = firstScalar(order, ['text']);
    if (orderText) return `Order: ${orderText}`;
  }

  return firstScalar(message, ['caption', 'body']);
}

export function extractWhatsAppMessages(payload: unknown): IncomingPlatformMessage[] {
  const messages: IncomingPlatformMessage[] = [];
  const root = asRecord(payload);

  for (const entryValue of asArray(root?.entry)) {
    const entry = asRecord(entryValue);
    for (const changeValue of asArray(entry?.changes)) {
      const change = asRecord(changeValue);
      const value = asRecord(change?.value);
      if (!value) continue;

      const contacts = asArray(value.contacts)
        .map((contact) => asRecord(contact))
        .filter((contact): contact is RecordValue => contact !== null);
      const metadata = asRecord(value.metadata);
      const to = firstScalar(metadata, ['display_phone_number', 'displayPhoneNumber']);

      for (const messageValue of asArray(value.messages)) {
        const message = asRecord(messageValue);
        if (!message) continue;

        const type = firstScalar(message, ['type']).toLowerCase();
        if (type === 'status' || type === 'acknowledgement' || type === 'ack') continue;

        const messageFrom = firstScalar(message, ['from']);
        const contact =
          contacts.find(
            (candidate) => firstScalar(candidate, ['wa_id', 'waId']) === messageFrom
          ) ?? contacts[0] ?? null;
        const waId = firstScalar(contact, ['wa_id', 'waId']);
        const profile = asRecord(contact?.profile);
        const profileName = firstScalar(profile, ['name']);
        const from = messageFrom || waId || profileName;

        const messageId = firstScalar(message, ['id']);
        const timestamp = firstScalar(message, ['timestamp']);
        if (!messageId && !from) continue;
        const externalId = messageId || `${from}_${timestamp || 'unknown'}`;

        messages.push({
          id: `wa_${externalId}`,
          platform: 'whatsapp',
          direction: 'incoming',
          externalId,
          from: from || waId || profileName || 'unknown',
          ...(to ? { to } : {}),
          text: whatsAppText(message),
          receivedAt: toIsoFromUnixSeconds(timestamp),
          raw: message,
          status: 'received',
        });
      }
    }
  }

  return messages;
}

function instagramText(message: RecordValue): string {
  const direct = firstScalar(message, ['text', 'body']);
  if (direct) return direct;

  const attachments = asArray(message.attachments)
    .map((attachment) => asRecord(attachment))
    .filter((attachment): attachment is RecordValue => attachment !== null)
    .map((attachment) => {
      const title = firstScalar(attachment, ['title', 'name']);
      const url = firstScalar(attachment, ['url', 'payload', 'file_url']);
      if (title && url && title !== url) return `${title} - ${url}`;
      return title || url;
    })
    .filter(Boolean);

  if (attachments.length) return attachments.join(' ');
  return firstScalar(message, ['caption']);
}

export function extractInstagramMessages(payload: unknown): IncomingPlatformMessage[] {
  const messages: IncomingPlatformMessage[] = [];
  const root = asRecord(payload);

  for (const entryValue of asArray(root?.entry)) {
    const entry = asRecord(entryValue);
    for (const eventValue of asArray(entry?.messaging)) {
      const event = asRecord(eventValue);
      if (!event) continue;

      const message = asRecord(event.message);
      if (!message) continue;
      if (event.delivery || event.read || event.echo === true || message.is_echo === true) continue;

      const sender = asRecord(event.sender);
      const recipient = asRecord(event.recipient);
      const from = firstScalar(sender, ['id']);
      const to = firstScalar(recipient, ['id']);
      const mid = firstScalar(message, ['mid', 'id']);
      const timestamp =
        firstScalar(event, ['timestamp']) ||
        firstScalar(message, ['timestamp']) ||
        firstScalar(entry, ['time']);
      if (!from) continue;
      const externalId = mid || timestamp;
      if (!externalId) continue;

      messages.push({
        id: `ig_${externalId}`,
        platform: 'instagram',
        direction: 'incoming',
        externalId,
        from,
        ...(to ? { to } : {}),
        text: instagramText(message),
        receivedAt: toIsoFromEventTimestamp(timestamp),
        raw: event,
        status: 'received',
      });
    }
  }

  return messages;
}
