import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { authErrorResponse, errorMessage } from '@/app/api/_lib/responses';
import { cloudUnavailableResponse, isCloudMode } from '@/app/api/_lib/server';
import {
  buildCategory,
  isNonEmptyString,
  isRecord,
  parseCategoryInput,
} from '@/app/api/_lib/validation';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { COLLECTIONS, deleteCategory, getPublicCatalog, saveCategory } from '@/lib/firebase/repositories';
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
  const parsed = parseCategoryInput(body);
  if (!parsed) {
    return NextResponse.json({ error: 'Invalid category payload.' }, { status: 400 });
  }

  const category = buildCategory(parsed, randomUUID(), new Date().toISOString());
  try {
    await saveCategory(category);
    return NextResponse.json(category);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to save the category.') }, { status: 500 });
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
  const parsed = parseCategoryInput(body);
  if (!parsed || !parsed.id) {
    return NextResponse.json({ error: 'A valid category id and payload are required.' }, { status: 400 });
  }

  const category = buildCategory(parsed, parsed.id, new Date().toISOString());
  try {
    await saveCategory(category);
    return NextResponse.json(category);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to save the category.') }, { status: 500 });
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
    return NextResponse.json({ error: 'A category id is required.' }, { status: 400 });
  }

  try {
    const db = getAdminFirestore();
    if (!db) return cloudUnavailableResponse();

    const snapshot = await db.collection(COLLECTIONS.categories).doc(id).get();
    if (!snapshot.exists) {
      return NextResponse.json({ success: false, error: 'Category not found.' }, { status: 404 });
    }

    const name = typeof snapshot.data()?.name === 'string' ? (snapshot.data()?.name as string) : '';
    const catalog = await getPublicCatalog();
    const inUse = catalog.products.some(
      (product) => product.categoryId === id || (name.length > 0 && product.category === name)
    );
    if (inUse) {
      return NextResponse.json(
        { error: 'This category is assigned to active products and cannot be deleted.' },
        { status: 400 }
      );
    }

    const deleted = await deleteCategory(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Category not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to delete the category.') }, { status: 500 });
  }
}
