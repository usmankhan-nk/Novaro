export interface ProductSizeStock {
  size: string; // e.g., "39", "40", "41", "42", "43", "44", "45"
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string; // category slug or name
  categoryId?: string;
  images: string[]; // URLs or base64 data URLs
  primaryImage: string;
  regularPrice: number;
  salePrice?: number;
  sizes: ProductSizeStock[];
  totalStock: number;
  sku: string;
  isFeatured: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
  status: 'active' | 'draft';
  createdAt: string;
  updatedAt: string;
  features?: string[];
  materials?: string;
  color?: string;
}

export type ProductFilter = {
  category?: string;
  search?: string;
  status?: 'active' | 'draft' | 'all';
  sortBy?: 'newest' | 'price-low' | 'price-high' | 'name-asc' | 'featured';
  featuredOnly?: boolean;
  newArrivalOnly?: boolean;
  bestsellerOnly?: boolean;
};
