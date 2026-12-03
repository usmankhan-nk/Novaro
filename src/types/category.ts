export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  itemCount?: number;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}
