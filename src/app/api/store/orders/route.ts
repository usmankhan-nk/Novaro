import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { errorMessage } from '@/app/api/_lib/responses';
import { cloudUnavailableResponse, isCloudMode } from '@/app/api/_lib/server';
import { isRecord, parseOrderSubmission, type ParsedOrderSubmission } from '@/app/api/_lib/validation';
import { createOrder, getPublicCatalog, OrderAlreadyExistsError } from '@/lib/firebase/repositories';
import { isValidPakistanWhatsAppNumber, normalizePakistanWhatsAppNumber } from '@/lib/utils';
import { generateOrderRecordMessage } from '@/lib/whatsapp';
import { OrderItemRecord, WebsiteOrder } from '@/types/order';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const requestTimestamps = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim() || 'unknown';
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

function allowRequest(ip: string): boolean {
  const now = Date.now();
  const timestamps = (requestTimestamps.get(ip) ?? []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS
  );

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestTimestamps.set(ip, timestamps);
    return false;
  }

  timestamps.push(now);
  requestTimestamps.set(ip, timestamps);
  return true;
}

function buildSubmissionFingerprint(
  submission: ParsedOrderSubmission,
  totals: { subtotal: number; deliveryCharge: number; finalTotal: number },
  receivingDestination: string
): string {
  const payload = {
    submissionId: submission.submissionId,
    customer: submission.customer,
    platform: submission.platform,
    items: submission.items,
    ...totals,
    receivingDestination,
  };
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

export async function POST(request: Request) {
  if (!isCloudMode()) {
    return cloudUnavailableResponse();
  }

  if (!allowRequest(getClientIp(request))) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }

  const body: unknown = await request.json().catch(() => null);
  const candidate = isRecord(body) && isRecord(body.order) ? body.order : body;
  const submission = parseOrderSubmission(candidate);
  if (!submission || !isRecord(candidate)) {
    return NextResponse.json({ error: 'Invalid order payload.' }, { status: 400 });
  }

  try {
    const catalog = await getPublicCatalog();
    const productsById = new Map(catalog.products.map((product) => [product.id, product]));
    const items: OrderItemRecord[] = [];
    let subtotal = 0;

    for (const item of submission.items) {
      const product = productsById.get(item.productId);
      if (!product || product.status !== 'active') {
        return NextResponse.json({ error: 'One or more ordered products are unavailable.' }, { status: 400 });
      }

      const expectedPrice = product.salePrice ?? product.regularPrice;
      if (item.unitPrice !== expectedPrice) {
        return NextResponse.json({ error: 'An item price does not match the current catalog.' }, { status: 400 });
      }

      const size = product.sizes.find((entry) => entry.size === item.selectedSize);
      if (!size || size.stock < item.quantity) {
        return NextResponse.json({ error: 'An ordered size is unavailable.' }, { status: 400 });
      }

      const lineTotal = item.unitPrice * item.quantity;
      subtotal += lineTotal;
      items.push({
        productId: product.id,
        productSlug: product.slug,
        name: product.name,
        image: product.images[0] || product.primaryImage,
        sku: product.sku,
        selectedSize: item.selectedSize,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal,
      });
    }

    const deliveryCharge =
      subtotal >= catalog.settings.freeDeliveryThreshold ? 0 : catalog.settings.deliveryCharge;
    const finalTotal = subtotal + deliveryCharge;
    const computed = { subtotal, deliveryCharge, finalTotal };

    for (const key of ['subtotal', 'deliveryCharge', 'finalTotal'] as const) {
      const supplied = candidate[key];
      if (supplied === undefined) continue;
      if (typeof supplied !== 'number' || !Number.isFinite(supplied) || supplied !== computed[key]) {
        return NextResponse.json({ error: `The submitted ${key} does not match the current totals.` }, { status: 400 });
      }
    }

    let receivingDestination = '';
    if (submission.platform === 'whatsapp') {
      if (!isValidPakistanWhatsAppNumber(catalog.settings.whatsappNumber)) {
        return NextResponse.json({ error: 'The store WhatsApp number is not configured correctly.' }, { status: 500 });
      }
      receivingDestination = normalizePakistanWhatsAppNumber(catalog.settings.whatsappNumber);
    } else {
      receivingDestination = (catalog.settings.instagramUrl || '').trim();
      if (!receivingDestination) {
        return NextResponse.json({ error: 'The store Instagram destination is not configured.' }, { status: 500 });
      }
    }

    const now = new Date();
    const createdAt = now.toISOString();
    const submissionFingerprint = buildSubmissionFingerprint(submission, computed, receivingDestination);
    const order: WebsiteOrder = {
      id: submission.submissionId,
      createdAt,
      updatedAt: createdAt,
      customer: submission.customer,
      platform: submission.platform,
      items,
      subtotal,
      deliveryCharge,
      finalTotal,
      status: 'new',
      internalNotes: '',
      statusHistory: [{ status: 'new', at: createdAt }],
      receivingDestination,
      source: 'website_checkout',
      submissionFingerprint,
      message: generateOrderRecordMessage({
        customer: submission.customer,
        items,
        subtotal,
        deliveryCharge,
        grandTotal: finalTotal,
        orderId: submission.submissionId,
      }),
    };

    try {
      await createOrder(order);
      return NextResponse.json({ success: true, order });
    } catch (error) {
      if (!(error instanceof OrderAlreadyExistsError)) throw error;

      const existingFingerprint = error.order.submissionFingerprint;
      if (existingFingerprint && existingFingerprint !== submissionFingerprint) {
        return NextResponse.json(
          { error: 'This order reference was already used for a different order.' },
          { status: 409 }
        );
      }

      return NextResponse.json({ success: true, order: error.order, duplicate: true });
    }
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to save the order.') }, { status: 500 });
  }
}
