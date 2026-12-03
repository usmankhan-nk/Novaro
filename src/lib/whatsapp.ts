import type { CartItem } from '@/types/cart';
import type { CheckoutFormData, OrderItemRecord } from '@/types/order';
import { formatPKR, normalizePakistanWhatsAppNumber } from './utils';

export interface WhatsAppOrderParams {
  whatsappNumber: string;
  customer: CheckoutFormData;
  items: CartItem[];
  subtotal: number;
  deliveryCharge: number;
  grandTotal: number;
  orderId?: string;
}

export interface OrderRecordMessageParams {
  customer: CheckoutFormData;
  items: OrderItemRecord[];
  subtotal: number;
  deliveryCharge: number;
  grandTotal: number;
  orderId: string;
}

export function generateOrderRecordMessage(params: OrderRecordMessageParams): string {
  const { customer, items, subtotal, deliveryCharge, grandTotal, orderId } = params;

  let message = `NEW ORDER INQUIRY - NOVARO FOOTWEAR\n`;
  message += `Order Reference: #${orderId}\n\n`;

  message += `CUSTOMER DETAILS:\n`;
  message += `- Name: ${customer.fullName}\n`;
  message += `- Phone: ${customer.phone}\n`;
  message += `- City: ${customer.city}\n`;
  message += `- Complete Address: ${customer.address}\n`;
  if (customer.orderNotes && customer.orderNotes.trim()) {
    message += `- Notes: ${customer.orderNotes.trim()}\n`;
  }

  message += `\nORDER ITEMS:\n`;
  items.forEach((item, index) => {
    message += `${index + 1}. ${item.name}\n`;
    message += `   Size: EU ${item.selectedSize}\n`;
    message += `   Quantity: ${item.quantity}\n`;
    message += `   Price: ${formatPKR(item.unitPrice)}\n`;
    message += `   Item Total: ${formatPKR(item.lineTotal)}\n`;
  });

  message += `\nSUMMARY:\n`;
  message += `- Subtotal: ${formatPKR(subtotal)}\n`;
  message += `- Delivery Charges: ${deliveryCharge === 0 ? 'FREE' : formatPKR(deliveryCharge)}\n`;
  message += `- Final Total: ${formatPKR(grandTotal)}\n\n`;
  message += `Please confirm availability and share payment/delivery details. Thank you.`;

  return message;
}

function toOrderItemRecords(items: CartItem[]): OrderItemRecord[] {
  return items.map((item) => ({
    productId: item.product.id,
    productSlug: item.product.slug,
    name: item.product.name,
    image: item.product.primaryImage || item.product.images[0] || '',
    sku: item.product.sku,
    selectedSize: item.selectedSize,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    lineTotal: item.unitPrice * item.quantity,
  }));
}

export function generateWhatsAppOrderMessage(params: WhatsAppOrderParams): string {
  return generateOrderRecordMessage({
    customer: params.customer,
    items: toOrderItemRecords(params.items),
    subtotal: params.subtotal,
    deliveryCharge: params.deliveryCharge,
    grandTotal: params.grandTotal,
    orderId: params.orderId || `NOV-${Date.now().toString().slice(-6)}`,
  });
}

export function createWhatsAppOrderLink(params: WhatsAppOrderParams): string {
  const cleanPhone = normalizePakistanWhatsAppNumber(params.whatsappNumber);
  const message = generateWhatsAppOrderMessage(params);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encoded}`;
}

export function generateInstagramOrderMessage(params: Omit<WhatsAppOrderParams, 'whatsappNumber'>): string {
  return generateWhatsAppOrderMessage({ ...params, whatsappNumber: '' });
}
