import { INITIAL_PRODUCTS } from '@/data/products';
import { apiRequest, getAppData, setAppData, subscribeData } from '@/lib/data/store';
import { Product, ProductFilter } from '@/types/product';
import { isCloudPersistence, notifyCloudUpdate, StorageService } from './storage-service';

const PRODUCTS_STORAGE_KEY = 'novaro_products_data';
const PRODUCTS_UPDATED_EVENT = 'novaro-products-updated';

function readLocalProducts(): Product[] {
  const stored = StorageService.getItem<Product[] | null>(PRODUCTS_STORAGE_KEY, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    StorageService.setItem(PRODUCTS_STORAGE_KEY, INITIAL_PRODUCTS);
    return INITIAL_PRODUCTS;
  }
  return stored;
}

export const ProductService = {
  getAll(): Product[] {
    if (isCloudPersistence()) return getAppData().products;
    return readLocalProducts();
  },

  getActive(): Product[] {
    return this.getAll().filter((product) => product.status === 'active');
  },

  getById(id: string): Product | null {
    return this.getAll().find((product) => product.id === id) || null;
  },

  getBySlug(slug: string): Product | null {
    return this.getAll().find((product) => product.slug === slug) || null;
  },

  filterProducts(products: Product[], filter: ProductFilter): Product[] {
    let result = [...products];

    if (filter.status && filter.status !== 'all') {
      result = result.filter((product) => product.status === filter.status);
    }

    if (filter.category && filter.category !== 'all') {
      const catLower = filter.category.toLowerCase();
      result = result.filter(
        (product) =>
          product.category.toLowerCase() === catLower ||
          product.categoryId?.toLowerCase() === catLower
      );
    }

    if (filter.search && filter.search.trim()) {
      const query = filter.search.toLowerCase().trim();
      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(query) ||
          product.description.toLowerCase().includes(query) ||
          product.sku.toLowerCase().includes(query) ||
          product.category.toLowerCase().includes(query)
      );
    }

    if (filter.featuredOnly) {
      result = result.filter((product) => product.isFeatured);
    }

    if (filter.newArrivalOnly) {
      result = result.filter((product) => product.isNewArrival);
    }

    if (filter.bestsellerOnly) {
      result = result.filter((product) => product.isBestseller);
    }

    if (filter.sortBy) {
      switch (filter.sortBy) {
        case 'price-low':
          result.sort((a, b) => (a.salePrice || a.regularPrice) - (b.salePrice || b.regularPrice));
          break;
        case 'price-high':
          result.sort((a, b) => (b.salePrice || b.regularPrice) - (a.salePrice || a.regularPrice));
          break;
        case 'name-asc':
          result.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case 'featured':
          result.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
          break;
        case 'newest':
        default:
          result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          break;
      }
    }

    return result;
  },

  async create(
    productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'totalStock'>
  ): Promise<Product> {
    if (isCloudPersistence()) {
      const created = await apiRequest<Product>('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(productData),
      });
      setAppData({
        products: [created, ...getAppData().products.filter((product) => product.id !== created.id)],
      });
      return created;
    }

    const all = this.getAll();
    const id = `nov-${Date.now().toString(36)}-${Math.random().toString(36).substr(2, 5)}`;
    const now = new Date().toISOString();
    const totalStock = (productData.sizes || []).reduce(
      (acc, curr) => acc + (Number(curr.stock) || 0),
      0
    );

    const newProduct: Product = {
      ...productData,
      id,
      totalStock,
      createdAt: now,
      updatedAt: now,
    };

    StorageService.setItem(PRODUCTS_STORAGE_KEY, [newProduct, ...all]);
    this.notifyUpdate();
    return newProduct;
  },

  async update(id: string, updates: Partial<Product>): Promise<Product | null> {
    if (isCloudPersistence()) {
      const current = this.getById(id);
      if (!current) return null;

      const newSizes = updates.sizes !== undefined ? updates.sizes : current.sizes;
      const totalStock = (newSizes || []).reduce(
        (acc, curr) => acc + (Number(curr.stock) || 0),
        0
      );
      const payload: Product = {
        ...current,
        ...updates,
        id,
        totalStock,
        updatedAt: new Date().toISOString(),
      };
      const saved = await apiRequest<Product>('/api/admin/products', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setAppData({
        products: getAppData().products.map((product) => (product.id === id ? saved : product)),
      });
      return saved;
    }

    const all = this.getAll();
    const index = all.findIndex((product) => product.id === id);
    if (index === -1) return null;

    const current = all[index];
    const newSizes = updates.sizes !== undefined ? updates.sizes : current.sizes;
    const totalStock = (newSizes || []).reduce(
      (acc, curr) => acc + (Number(curr.stock) || 0),
      0
    );
    const updatedProduct: Product = {
      ...current,
      ...updates,
      id,
      totalStock,
      updatedAt: new Date().toISOString(),
    };

    all[index] = updatedProduct;
    StorageService.setItem(PRODUCTS_STORAGE_KEY, all);
    this.notifyUpdate();
    return updatedProduct;
  },

  async delete(id: string): Promise<boolean> {
    if (isCloudPersistence()) {
      const result = await apiRequest<{ success?: boolean }>('/api/admin/products', {
        method: 'DELETE',
        body: JSON.stringify({ id }),
      });
      if (!result?.success) return false;
      setAppData({ products: getAppData().products.filter((product) => product.id !== id) });
      return true;
    }

    const all = this.getAll();
    const filtered = all.filter((product) => product.id !== id);
    if (filtered.length === all.length) return false;

    StorageService.setItem(PRODUCTS_STORAGE_KEY, filtered);
    this.notifyUpdate();
    return true;
  },

  async resetToDefaults(): Promise<Product[]> {
    if (isCloudPersistence()) {
      throw new Error('Use migration utility');
    }
    StorageService.setItem(PRODUCTS_STORAGE_KEY, INITIAL_PRODUCTS);
    this.notifyUpdate();
    return INITIAL_PRODUCTS;
  },

  notifyUpdate(): void {
    if (isCloudPersistence()) {
      notifyCloudUpdate();
      return;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(PRODUCTS_UPDATED_EVENT));
    }
  },

  subscribe(callback: () => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handler = () => callback();
    window.addEventListener(PRODUCTS_UPDATED_EVENT, handler);
    window.addEventListener('storage', handler);
    const unsubscribeData = subscribeData(handler);
    return () => {
      window.removeEventListener(PRODUCTS_UPDATED_EVENT, handler);
      window.removeEventListener('storage', handler);
      unsubscribeData();
    };
  },
};
