import { CartItem } from './cart';

export interface CheckoutFormData {
  fullName: string;
  phone: string;
  city: string;
  address: string;
  orderNotes?: string;
}

export type OrderStatus = 'new' | 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItemRecord {
  productId: string;
  productSlug: string;
  name: string;
  image: string;
  sku: string;
  selectedSize: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface WebsiteOrder {
  id: string;
  createdAt: string;
  updatedAt: string;
  customer: CheckoutFormData;
  platform: 'whatsapp' | 'instagram';
  items: OrderItemRecord[];
  subtotal: number;
  deliveryCharge: number;
  finalTotal: number;
  status: OrderStatus;
  internalNotes: string;
  statusHistory: Array<{ status: OrderStatus; at: string; note?: string }>;
  receivingDestination: string;
  message: string;
  source: 'website_checkout';
  submissionFingerprint?: string;
}

export interface NewOrderInput {
  submissionId: string;
  customer: CheckoutFormData;
  platform: 'whatsapp' | 'instagram';
  items: OrderItemRecord[];
  subtotal: number;
  deliveryCharge: number;
  finalTotal: number;
  receivingDestination: string;
  message: string;
}

export interface OrderDetails {
  id: string;
  customer: CheckoutFormData;
  items: CartItem[];
  subtotal: number;
  deliveryCharge: number;
  grandTotal: number;
  date: string;
  status: 'pending_whatsapp' | 'pending_instagram' | 'placed' | OrderStatus;
}
