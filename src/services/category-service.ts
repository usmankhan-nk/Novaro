import { INITIAL_CATEGORIES } from '@/data/categories';
import { apiRequest, getAppData, setAppData, subscribeData } from '@/lib/data/store';
import { Category } from '@/types/category';
import { isCloudPersistence, notifyCloudUpdate, StorageService } from './storage-service';
import { ProductService } from './product-service';

const CATEGORIES_STORAGE_KEY = 'novaro_categories_data';
const CATEGORIES_UPDATED_EVENT = 'novaro-categories-updated';

function readLocalCategories(): Category[] {
  const stored = StorageService.getItem<Category[] | null>(CATEGORIES_STORAGE_KEY, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    StorageService.setItem(CATEGORIES_STORAGE_KEY, INITIAL_CATEGORIES);
    return INITIAL_CATEGORIES;
  }
  return stored;
}

export const CategoryService = {
  getAll(): Category[] {
    if (isCloudPersistence()) return getAppData().categories;
    return readLocalCategories();
  },

  getActive(): Category[] {
    return this.getAll().filter((category) => category.status === 'active');
  },

  getById(id: string): Category | null {
    return this.getAll().find((category) => category.id === id) || null;
  },

  getBySlug(slug: string): Category | null {
    return this.getAll().find((category) => category.slug === slug) || null;
  },

  getProductsCount(categoryId: string, categoryName: string): number {
    return ProductService.getAll().filter(
      (product) =>
        product.categoryId === categoryId ||
        product.category.toLowerCase() === categoryName.toLowerCase()
    ).length;
  },

  async create(categoryData: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Promise<Category> {
    if (isCloudPersistence()) {
      const created = await apiRequest<Category>('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify(categoryData),
      });
      setAppData({
        categories: [...getAppData().categories.filter((category) => category.id !== created.id), created],
      });
      return created;
    }

    const all = this.getAll();
    const id = `cat-${Date.now().toString(36)}`;
    const now = new Date().toISOString();
    const newCategory: Category = {
      ...categoryData,
      id,
      createdAt: now,
      updatedAt: now,
    };

    StorageService.setItem(CATEGORIES_STORAGE_KEY, [...all, newCategory]);
    this.notifyUpdate();
    return newCategory;
  },

  async update(id: string, updates: Partial<Category>): Promise<Category | null> {
    if (isCloudPersistence()) {
      const current = this.getById(id);
      if (!current) return null;
      const payload: Category = {
        ...current,
        ...updates,
        id,
        updatedAt: new Date().toISOString(),
      };
      const saved = await apiRequest<Category>('/api/admin/categories', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setAppData({
        categories: getAppData().categories.map((category) => (category.id === id ? saved : category)),
      });
      return saved;
    }

    const all = this.getAll();
    const index = all.findIndex((category) => category.id === id);
    if (index === -1) return null;

    const updatedCategory: Category = {
      ...all[index],
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };

    all[index] = updatedCategory;
    StorageService.setItem(CATEGORIES_STORAGE_KEY, all);
    this.notifyUpdate();
    return updatedCategory;
  },

  async delete(id: string): Promise<{ success: boolean; reason?: string }> {
    if (isCloudPersistence()) {
      const result = await apiRequest<{ success?: boolean; error?: string }>(
        '/api/admin/categories',
        {
          method: 'DELETE',
          body: JSON.stringify({ id }),
        }
      );
      if (!result?.success) {
        return { success: false, reason: result?.error || 'Category could not be deleted.' };
      }
      setAppData({
        categories: getAppData().categories.filter((category) => category.id !== id),
      });
      return { success: true };
    }

    const category = this.getById(id);
    if (!category) return { success: false, reason: 'Category not found' };

    const count = this.getProductsCount(id, category.name);
    if (count > 0) {
      return {
        success: false,
        reason: `Cannot delete "${category.name}" because it still contains ${count} assigned product(s). Please reassign or remove these products first.`,
      };
    }

    const all = this.getAll();
    const filtered = all.filter((entry) => entry.id !== id);
    StorageService.setItem(CATEGORIES_STORAGE_KEY, filtered);
    this.notifyUpdate();
    return { success: true };
  },

  async resetToDefaults(): Promise<Category[]> {
    if (isCloudPersistence()) {
      throw new Error('Use migration utility');
    }
    StorageService.setItem(CATEGORIES_STORAGE_KEY, INITIAL_CATEGORIES);
    this.notifyUpdate();
    return INITIAL_CATEGORIES;
  },

  notifyUpdate(): void {
    if (isCloudPersistence()) {
      notifyCloudUpdate();
      return;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(CATEGORIES_UPDATED_EVENT));
    }
  },

  subscribe(callback: () => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handler = () => callback();
    window.addEventListener(CATEGORIES_UPDATED_EVENT, handler);
    window.addEventListener('storage', handler);
    const unsubscribeData = subscribeData(handler);
    return () => {
      window.removeEventListener(CATEGORIES_UPDATED_EVENT, handler);
      window.removeEventListener('storage', handler);
      unsubscribeData();
    };
  },
};
