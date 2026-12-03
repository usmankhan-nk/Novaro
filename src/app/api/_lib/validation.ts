import { DEFAULT_STORE_CONFIG, normalizeStoreSettings } from '@/config/store';
import { isValidOrderSubmissionId } from '@/lib/utils';
import { Category } from '@/types/category';
import { HeroConfig, HeroConfigInput } from '@/types/hero';
import { CheckoutFormData, OrderStatus, WebsiteOrder } from '@/types/order';
import { Product, ProductSizeStock } from '@/types/product';
import { StoreSettings } from '@/types/settings';

export const ORDER_STATUSES: OrderStatus[] = [
  'new',
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

const HERO_BEHAVIORS = ['continuous', 'alternate', 'drag-only'] as const;
const HERO_LIGHTING = ['studio', 'cool', 'warm'] as const;

export interface ParsedProductInput {
  fields: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;
  id?: string;
  createdAt?: string;
}

export interface ParsedCategoryInput {
  fields: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>;
  id?: string;
  createdAt?: string;
}

export interface ParsedOrderItemInput {
  productId: string;
  selectedSize: string;
  quantity: number;
  unitPrice: number;
}

export interface ParsedOrderSubmission {
  submissionId: string;
  customer: CheckoutFormData;
  platform: 'whatsapp' | 'instagram';
  items: ParsedOrderItemInput[];
  receivingDestination: string;
  message: string;
}

export interface ParsedStoreAdminPatch {
  products?: Product[];
  categories?: Category[];
  settings?: StoreSettings;
  hero?: HeroConfig;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isNonEmptyString(value: unknown, maxLength = 5000): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as string[]).includes(value);
}

function optionalString(value: unknown, maxLength = 5000): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || value.length > maxLength) return undefined;
  return value;
}

function parseStringArray(value: unknown, maxItems = 100): string[] | null {
  if (!Array.isArray(value) || value.length > maxItems) return null;
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || item.length > 2000) return null;
    result.push(item);
  }
  return result;
}

function parseProductSizes(value: unknown): ProductSizeStock[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) return null;
  const result: ProductSizeStock[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) return null;
    if (!isNonEmptyString(entry.size, 40)) return null;
    if (!Number.isInteger(entry.stock) || (entry.stock as number) < 0) return null;
    result.push({ size: entry.size.trim(), stock: entry.stock as number });
  }
  return result;
}

export function parseProductInput(value: unknown): ParsedProductInput | null {
  if (!isRecord(value)) return null;

  const id = optionalString(value.id, 200);
  const createdAt = optionalString(value.createdAt, 100);
  if (id === undefined || createdAt === undefined) return null;

  if (!isNonEmptyString(value.name, 300)) return null;
  if (!isNonEmptyString(value.slug, 300)) return null;
  if (!isNonEmptyString(value.description, 20000)) return null;
  if (!isNonEmptyString(value.category, 300)) return null;
  if (!isNonEmptyString(value.primaryImage, 2000)) return null;
  if (!isFiniteNumber(value.regularPrice) || value.regularPrice < 0) return null;
  if (!isNonEmptyString(value.sku, 200)) return null;
  if (value.status !== 'active' && value.status !== 'draft') return null;
  if (typeof value.isFeatured !== 'boolean') return null;
  if (typeof value.isBestseller !== 'boolean') return null;
  if (typeof value.isNewArrival !== 'boolean') return null;

  const images = parseStringArray(value.images, 50);
  const features = value.features === undefined ? null : parseStringArray(value.features, 50);
  const sizes = parseProductSizes(value.sizes);
  if (!images || features === null || !sizes) return null;

  const categoryId = optionalString(value.categoryId, 200);
  const materials = optionalString(value.materials, 5000);
  const color = optionalString(value.color, 300);
  if (categoryId === undefined || materials === undefined || color === undefined) return null;

  let salePrice: number | undefined;
  if (value.salePrice !== undefined && value.salePrice !== null) {
    if (!isFiniteNumber(value.salePrice) || value.salePrice < 0) return null;
    salePrice = value.salePrice;
  }

  return {
    id: id || undefined,
    createdAt: createdAt || undefined,
    fields: {
      name: value.name.trim(),
      slug: value.slug.trim(),
      description: value.description,
      category: value.category.trim(),
      ...(categoryId ? { categoryId } : {}),
      images,
      primaryImage: value.primaryImage,
      regularPrice: value.regularPrice,
      ...(salePrice === undefined ? {} : { salePrice }),
      sizes,
      totalStock: sizes.reduce((sum, size) => sum + size.stock, 0),
      sku: value.sku.trim(),
      isFeatured: value.isFeatured,
      isBestseller: value.isBestseller,
      isNewArrival: value.isNewArrival,
      status: value.status,
      ...(features === null ? {} : { features }),
      ...(materials ? { materials } : {}),
      ...(color ? { color } : {}),
    },
  };
}

export function buildProduct(parsed: ParsedProductInput, id: string, now: string): Product {
  return {
    ...parsed.fields,
    id,
    createdAt: parsed.createdAt || now,
    updatedAt: now,
  };
}

export function parseCategoryInput(value: unknown): ParsedCategoryInput | null {
  if (!isRecord(value)) return null;

  const id = optionalString(value.id, 200);
  const createdAt = optionalString(value.createdAt, 100);
  if (id === undefined || createdAt === undefined) return null;

  if (!isNonEmptyString(value.name, 300)) return null;
  if (!isNonEmptyString(value.slug, 300)) return null;
  if (!isNonEmptyString(value.description, 20000)) return null;
  if (!isNonEmptyString(value.image, 2000)) return null;
  if (value.status !== 'active' && value.status !== 'inactive') return null;

  let itemCount: number | undefined;
  if (value.itemCount !== undefined && value.itemCount !== null) {
    if (!Number.isInteger(value.itemCount) || (value.itemCount as number) < 0) return null;
    itemCount = value.itemCount as number;
  }

  return {
    id: id || undefined,
    createdAt: createdAt || undefined,
    fields: {
      name: value.name.trim(),
      slug: value.slug.trim(),
      description: value.description,
      image: value.image,
      ...(itemCount === undefined ? {} : { itemCount }),
      status: value.status,
    },
  };
}

export function buildCategory(parsed: ParsedCategoryInput, id: string, now: string): Category {
  return {
    ...parsed.fields,
    id,
    createdAt: parsed.createdAt || now,
    updatedAt: now,
  };
}

export function mergeStoreSettings(value: unknown): StoreSettings | null {
  if (!isRecord(value)) return null;

  const defaults: Record<string, unknown> = { ...DEFAULT_STORE_CONFIG };
  const result: Record<string, unknown> = { ...DEFAULT_STORE_CONFIG };

  for (const [key, current] of Object.entries(defaults)) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
    const incoming = value[key];

    if (Array.isArray(current)) {
      const strings = parseStringArray(incoming, 200);
      if (!strings) return null;
      result[key] = strings;
      continue;
    }

    if (typeof current === 'string') {
      if (typeof incoming !== 'string' || incoming.length > 20000) return null;
      result[key] = incoming;
      continue;
    }

    if (typeof current === 'number') {
      if (!isFiniteNumber(incoming) || incoming < 0) return null;
      result[key] = incoming;
      continue;
    }

    if (typeof current === 'boolean') {
      if (typeof incoming !== 'boolean') return null;
      result[key] = incoming;
      continue;
    }

    return null;
  }

  const settings = result as unknown as StoreSettings;
  if (settings.orderPlatform !== 'whatsapp' && settings.orderPlatform !== 'instagram') return null;
  return normalizeStoreSettings(settings).settings;
}

function parseHttpsUrl(value: unknown): string | null | undefined {
  if (value === null) return null;
  if (!isNonEmptyString(value, 2000)) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? value : undefined;
  } catch {
    return undefined;
  }
}

export function parseHeroInput(value: unknown): HeroConfigInput | null {
  if (!isRecord(value)) return null;

  if (typeof value.enabled !== 'boolean') return null;
  if (typeof value.published !== 'boolean') return null;
  if (typeof value.mouseInteraction !== 'boolean') return null;
  if (typeof value.mobileOptimized !== 'boolean') return null;
  if (value.modelFormat !== 'glb' && value.modelFormat !== 'gltf') return null;
  if (typeof value.rotationBehavior !== 'string') return null;
  if (!(HERO_BEHAVIORS as readonly string[]).includes(value.rotationBehavior)) return null;
  if (typeof value.lightingPreset !== 'string') return null;
  if (!(HERO_LIGHTING as readonly string[]).includes(value.lightingPreset)) return null;
  if (!isFiniteNumber(value.rotationSpeed) || value.rotationSpeed < -2 || value.rotationSpeed > 2) {
    return null;
  }

  const modelUrl = parseHttpsUrl(value.modelUrl);
  if (modelUrl === undefined) return null;

  const modelPublicId = optionalString(value.modelPublicId, 500);
  if (modelPublicId === undefined) return null;

  return {
    enabled: value.enabled,
    published: value.published,
    modelUrl,
    modelPublicId: modelPublicId || null,
    modelFormat: value.modelFormat,
    rotationBehavior: value.rotationBehavior as HeroConfigInput['rotationBehavior'],
    rotationSpeed: value.rotationSpeed,
    mouseInteraction: value.mouseInteraction,
    lightingPreset: value.lightingPreset as HeroConfigInput['lightingPreset'],
    mobileOptimized: value.mobileOptimized,
  };
}

export function parseOrderSubmission(value: unknown): ParsedOrderSubmission | null {
  if (!isRecord(value)) return null;
  if (!isValidOrderSubmissionId(value.submissionId)) return null;

  const customer = value.customer;
  if (!isRecord(customer)) return null;
  if (!isNonEmptyString(customer.fullName, 200)) return null;
  if (!isNonEmptyString(customer.phone, 100)) return null;
  if (!isNonEmptyString(customer.city, 200)) return null;
  if (!isNonEmptyString(customer.address, 1000)) return null;

  const orderNotes = optionalString(customer.orderNotes, 2000);
  if (orderNotes === undefined) return null;

  if (value.platform !== 'whatsapp' && value.platform !== 'instagram') return null;
  if (!isNonEmptyString(value.receivingDestination, 2000)) return null;
  if (!isNonEmptyString(value.message, 20000)) return null;
  if (!Array.isArray(value.items) || value.items.length === 0 || value.items.length > 100) return null;

  const items: ParsedOrderItemInput[] = [];
  for (const entry of value.items) {
    if (!isRecord(entry)) return null;
    if (!isNonEmptyString(entry.productId, 200)) return null;
    if (!isNonEmptyString(entry.selectedSize, 100)) return null;
    if (!Number.isInteger(entry.quantity) || (entry.quantity as number) < 1 || (entry.quantity as number) > 100) {
      return null;
    }
    if (!isFiniteNumber(entry.unitPrice) || entry.unitPrice < 0) return null;
    items.push({
      productId: entry.productId.trim(),
      selectedSize: entry.selectedSize.trim(),
      quantity: entry.quantity as number,
      unitPrice: entry.unitPrice,
    });
  }

  const parsedCustomer: CheckoutFormData = {
    fullName: customer.fullName.trim(),
    phone: customer.phone.trim(),
    city: customer.city.trim(),
    address: customer.address.trim(),
    ...(orderNotes ? { orderNotes } : {}),
  };

  return {
    submissionId: value.submissionId,
    customer: parsedCustomer,
    platform: value.platform,
    items,
    receivingDestination: value.receivingDestination.trim(),
    message: value.message.trim(),
  };
}

export function parseStoreAdminPatch(value: unknown): ParsedStoreAdminPatch | null {
  if (!isRecord(value)) return null;

  const patch: ParsedStoreAdminPatch = {};
  const now = new Date().toISOString();

  if ('products' in value) {
    if (!Array.isArray(value.products) || value.products.length > 2000) return null;
    const products: Product[] = [];
    for (const entry of value.products) {
      const parsed = parseProductInput(entry);
      if (!parsed || !parsed.id) return null;
      products.push(buildProduct(parsed, parsed.id, now));
    }
    patch.products = products;
  }

  if ('categories' in value) {
    if (!Array.isArray(value.categories) || value.categories.length > 500) return null;
    const categories: Category[] = [];
    for (const entry of value.categories) {
      const parsed = parseCategoryInput(entry);
      if (!parsed || !parsed.id) return null;
      categories.push(buildCategory(parsed, parsed.id, now));
    }
    patch.categories = categories;
  }

  if ('settings' in value) {
    const settings = mergeStoreSettings(value.settings);
    if (!settings) return null;
    patch.settings = settings;
  }

  if ('hero' in value) {
    const heroInput = parseHeroInput(value.hero);
    if (!heroInput) return null;
    const hero: HeroConfig = { ...heroInput, updatedAt: now };
    patch.hero = hero;
  }

  if ('orders' in value && !Array.isArray(value.orders)) return null;
  if ('messages' in value && !Array.isArray(value.messages)) return null;

  return patch;
}

export function statusHistoryEntry(status: OrderStatus, at: string): WebsiteOrder['statusHistory'][number] {
  return { status, at };
}
