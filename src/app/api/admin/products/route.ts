import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { authErrorResponse, errorMessage } from '@/app/api/_lib/responses';
import { cloudUnavailableResponse, isCloudMode } from '@/app/api/_lib/server';
import {
  buildProduct,
  isNonEmptyString,
  isRecord,
  parseProductInput,
} from '@/app/api/_lib/validation';
import { deleteProduct, saveProduct } from '@/lib/firebase/repositories';
import { requireAdmin } from '@/lib/server-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) return cloudUnavailableResponse();

  const body: unknown = await request.json().catch(() => null);
  const parsed = parseProductInput(body);
  if (!parsed) {
    return NextResponse.json({ error: 'Invalid product payload.' }, { status: 400 });
  }

  const product = buildProduct(parsed, randomUUID(), new Date().toISOString());
  try {
    await saveProduct(product);
    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to save the product.') }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) return cloudUnavailableResponse();

  const body: unknown = await request.json().catch(() => null);
  const parsed = parseProductInput(body);
  if (!parsed || !parsed.id) {
    return NextResponse.json({ error: 'A valid product id and payload are required.' }, { status: 400 });
  }

  const product = buildProduct(parsed, parsed.id, new Date().toISOString());
  try {
    await saveProduct(product);
    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to save the product.') }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudMode()) return cloudUnavailableResponse();

  const body: unknown = await request.json().catch(() => null);
  const id = isRecord(body) && typeof body.id === 'string' ? body.id.trim() : '';
  if (!isNonEmptyString(id, 200)) {
    return NextResponse.json({ error: 'A product id is required.' }, { status: 400 });
  }

  try {
    const deleted = await deleteProduct(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Product not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to delete the product.') }, { status: 500 });
  }
}
