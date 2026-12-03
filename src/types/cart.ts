import { Product } from './product';

export interface CartItem {
  id: string; // unique identifier combination of productId + size
  product: Product;
  selectedSize: string;
  quantity: number;
  unitPrice: number;
}

export interface CartState {
  items: CartItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  totalItems: number;
}
