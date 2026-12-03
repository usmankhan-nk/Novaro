import { NextResponse } from 'next/server';
import { authErrorResponse, errorMessage } from '@/app/api/_lib/responses';
import { cloudUnavailableResponse, isCloudMode } from '@/app/api/_lib/server';
import {
  isNonEmptyString,
  isOrderStatus,
  isRecord,
  statusHistoryEntry,
} from '@/app/api/_lib/validation';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { COLLECTIONS, getAdminCatalog, updateOrder } from '@/lib/firebase/repositories';
import { requireAdmin } from '@/lib/server-auth';
import { WebsiteOrder } from '@/types/order';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) return cloudUnavailableResponse();

  try {
    const catalog = await getAdminCatalog();
    return NextResponse.json(catalog.orders);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to load orders.') }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) return cloudUnavailableResponse();

  const body: unknown = await request.json().catch(() => null);
  if (!isRecord(body)) {
    return NextResponse.json({ error: 'Invalid order update payload.' }, { status: 400 });
  }

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  if (!isNonEmptyString(id, 200)) {
    return NextResponse.json({ error: 'An order id is required.' }, { status: 400 });
  }

  const hasStatus = 'status' in body;
  const hasNotes = 'internalNotes' in body;
  if (!hasStatus && !hasNotes) {
    return NextResponse.json({ error: 'A status or internal note is required.' }, { status: 400 });
  }

  if (hasStatus && !isOrderStatus(body.status)) {
    return NextResponse.json({ error: 'Invalid order status.' }, { status: 400 });
  }

  if (hasNotes && typeof body.internalNotes !== 'string') {
    return NextResponse.json({ error: 'Invalid internal notes.' }, { status: 400 });
  }

  try {
    const db = getAdminFirestore();
    if (!db) return cloudUnavailableResponse();

    const snapshot = await db.collection(COLLECTIONS.orders).doc(id).get();
    if (!snapshot.exists) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const existing = snapshot.data() as Partial<WebsiteOrder>;
    const now = new Date().toISOString();
    const patch: Parameters<typeof updateOrder>[1] = { updatedAt: now };

    if (hasStatus) {
      const status = body.status as WebsiteOrder['status'];
      patch.status = status;
      if (status !== existing.status) {
        const history = Array.isArray(existing.statusHistory)
          ? (existing.statusHistory as WebsiteOrder['statusHistory'])
          : [];
        patch.statusHistory = [...history, statusHistoryEntry(status, now)];
      }
    }

    if (hasNotes) {
      patch.internalNotes = body.internalNotes as string;
    }

    const updated = await updateOrder(id, patch);
    if (!updated) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to update the order.') }, { status: 500 });
  }
}
