import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { authErrorResponse, errorMessage } from '@/app/api/_lib/responses';
import { getAdminStorageBucket } from '@/lib/firebase/admin';
import { requireAdmin } from '@/lib/server-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const CACHE_CONTROL = 'public, max-age=31536000';
const ALLOWED_DECLARED_TYPES = new Set([
  '',
  'application/json',
  'application/octet-stream',
  'model/gltf+json',
  'model/gltf-binary',
]);

function isGlb(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  if (bytes[0] !== 0x67 || bytes[1] !== 0x6c || bytes[2] !== 0x54 || bytes[3] !== 0x46) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return view.getUint32(4, true) === 2 && view.getUint32(8, true) === bytes.length;
}

function isGltf(bytes: Uint8Array): boolean {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(bytes).toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return false;
    const asset = (parsed as { asset?: { version?: unknown } }).asset;
    return typeof asset?.version === 'string' && asset.version.startsWith('2');
  } catch {
    return false;
  }
}

function isUploadFile(value: FormDataEntryValue | null | undefined): value is File {
  return (
    typeof value === 'object' &&
    value !== null &&
    'arrayBuffer' in value &&
    typeof value.arrayBuffer === 'function' &&
    'size' in value &&
    typeof value.size === 'number' &&
    'type' in value &&
    typeof value.type === 'string' &&
    'name' in value &&
    typeof value.name === 'string'
  );
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  const bucket = getAdminStorageBucket();
  if (!bucket) {
    return NextResponse.json({ error: 'Firebase Storage is not configured.' }, { status: 503 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!isUploadFile(file)) {
    return NextResponse.json({ error: 'A file field is required.' }, { status: 400 });
  }

  const declaredType = file.type.trim().toLowerCase();
  const name = file.name.toLowerCase();
  const isBinaryName = name.endsWith('.glb');
  const isJsonName = name.endsWith('.gltf');
  if (!isBinaryName && !isJsonName) {
    return NextResponse.json(
      { error: 'Only GLB and GLTF model files are allowed.' },
      { status: 400 }
    );
  }
  if (!ALLOWED_DECLARED_TYPES.has(declaredType)) {
    return NextResponse.json(
      { error: 'The declared model content type is not allowed.' },
      { status: 400 }
    );
  }
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: 'The model must be between 1 byte and 25 MB.' }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const modelFormat = isBinaryName ? 'glb' : 'gltf';
  const isValidModel = isBinaryName ? isGlb(bytes) : isGltf(bytes);
  if (!isValidModel) {
    return NextResponse.json(
      { error: 'The file contents do not match a valid GLB or GLTF model.' },
      { status: 400 }
    );
  }

  const resolvedContentType = isBinaryName ? 'model/gltf-binary' : 'model/gltf+json';
  const path = `models/${randomUUID()}.${modelFormat}`;

  try {
    const modelFile = bucket.file(path);
    await modelFile.save(bytes, {
      contentType: resolvedContentType,
      metadata: { cacheControl: CACHE_CONTROL },
    });
    await modelFile.makePublic();

    return NextResponse.json({
      modelUrl: modelFile.publicUrl(),
      modelPublicId: path,
      modelFormat,
      bytes: bytes.length,
      contentType: resolvedContentType,
    });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to upload the 3D model.') }, { status: 500 });
  }
}
