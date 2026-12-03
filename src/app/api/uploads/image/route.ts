import { NextResponse } from 'next/server';
import { authErrorResponse, errorMessage } from '@/app/api/_lib/responses';
import { CLOUDINARY_CONFIG_ERROR, isCloudinaryReady, uploadImage } from '@/lib/cloudinary/server';
import { requireAdmin } from '@/lib/server-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

function hasImageSignature(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;
  const matches = (offset: number, value: string) =>
    value.split('').every((char, index) => bytes[offset + index] === char.charCodeAt(0));

  switch (mimeType) {
    case 'image/jpeg':
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case 'image/png':
      return matches(0, '\x89PNG\r\n\x1a\n');
    case 'image/webp':
      return matches(0, 'RIFF') && matches(8, 'WEBP');
    case 'image/avif':
      return (
        matches(4, 'ftyp') &&
        (matches(8, 'avif') || matches(8, 'avis') || matches(8, 'mif1'))
      );
    default:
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
    typeof value.type === 'string'
  );
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResponse(error);
  }

  if (!isCloudinaryReady()) {
    return NextResponse.json({ error: CLOUDINARY_CONFIG_ERROR }, { status: 503 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!isUploadFile(file)) {
    return NextResponse.json({ error: 'A file field is required.' }, { status: 400 });
  }
  const mimeType = file.type.toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
    return NextResponse.json(
      { error: 'Only JPG, PNG, WEBP, and AVIF images are allowed.' },
      { status: 400 }
    );
  }
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: 'The image must be between 1 byte and 5 MB.' }, { status: 400 });
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return NextResponse.json({ error: 'Unable to read the uploaded file.' }, { status: 400 });
  }
  if (!hasImageSignature(bytes, mimeType)) {
    return NextResponse.json(
      { error: 'The file does not appear to be a valid image.' },
      { status: 400 }
    );
  }

  try {
    const result = await uploadImage(bytes, { folder: 'novaro' });
    return NextResponse.json({
      secureUrl: result.secureUrl,
      publicId: result.publicId,
      width: result.width ?? null,
      height: result.height ?? null,
      format: result.format ?? null,
      bytes: result.bytes,
    });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error, 'Unable to upload the image.') }, { status: 500 });
  }
}
