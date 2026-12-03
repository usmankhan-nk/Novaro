import { OrderStatus, WebsiteOrder } from '@/types/order';
import { formatPKR, normalizePakistanWhatsAppNumber } from '@/lib/utils';

export const ORDER_STATUSES: OrderStatus[] = [
  'new',
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function getOrderStatusBadgeClass(status: OrderStatus): string {
  const classes: Record<OrderStatus, string> = {
    new: 'bg-white/10 border border-novaro-silver/50 text-white',
    pending: 'bg-amber-950/70 border border-amber-500/40 text-amber-300',
    confirmed: 'bg-sky-950/70 border border-sky-500/40 text-sky-300',
    processing: 'bg-violet-950/70 border border-violet-500/40 text-violet-300',
    shipped: 'bg-indigo-950/70 border border-indigo-500/40 text-indigo-300',
    delivered: 'bg-emerald-950/70 border border-emerald-500/40 text-emerald-300',
    cancelled: 'bg-red-950/70 border border-red-500/40 text-red-300',
  };

  return classes[status] ?? 'bg-novaro-darkgrey border border-novaro-border text-novaro-silver';
}

export function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;

  return date.toLocaleString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildOrderSummaryText(order: WebsiteOrder): string {
  const lines: string[] = [
    `ORDER ${order.id}`,
    `Status: ${order.status}`,
    `Placed: ${formatOrderDate(order.createdAt)}`,
    `Last Updated: ${formatOrderDate(order.updatedAt)}`,
    `Platform: ${order.platform}`,
    `Source: ${order.source}`,
    `Receiving Destination: ${order.receivingDestination || 'Not specified'}`,
    '',
    'CUSTOMER DETAILS:',
    `Name: ${order.customer.fullName}`,
    `Phone: ${order.customer.phone}`,
    `City: ${order.customer.city}`,
    `Address: ${order.customer.address}`,
    `Order Notes: ${order.customer.orderNotes?.trim() || 'None'}`,
    '',
    'ITEMS:',
  ];

  if (order.items.length === 0) {
    lines.push('No saved items.');
  } else {
    order.items.forEach((item, index) => {
      lines.push(
        `${index + 1}. ${item.name}`,
        `   Product ID: ${item.productId}`,
        `   Slug: ${item.productSlug}`,
        `   SKU: ${item.sku || 'Not specified'}`,
        `   Size: ${item.selectedSize}`,
        `   Quantity: ${item.quantity}`,
        `   Unit Price: ${formatPKR(item.unitPrice)}`,
        `   Line Total: ${formatPKR(item.lineTotal)}`,
        `   Image: ${item.image || 'Not specified'}`
      );
    });
  }

  lines.push(
    '',
    'TOTALS:',
    `Subtotal: ${formatPKR(order.subtotal)}`,
    `Delivery Charge: ${order.deliveryCharge === 0 ? 'FREE' : formatPKR(order.deliveryCharge)}`,
    `Final Total: ${formatPKR(order.finalTotal)}`,
    '',
    `Internal Notes: ${order.internalNotes.trim() || 'None'}`,
    '',
    'STATUS HISTORY:'
  );

  if (order.statusHistory.length === 0) {
    lines.push('No status history recorded.');
  } else {
    order.statusHistory.forEach((entry, index) => {
      lines.push(
        `${index + 1}. ${entry.status} - ${formatOrderDate(entry.at)}${entry.note ? ` | ${entry.note}` : ''}`
      );
    });
  }

  lines.push('', 'ORDER MESSAGE:', order.message || 'No message saved.');

  return lines.join('\n');
}

export function buildCustomerContactText(order: WebsiteOrder): string {
  return [
    `Order: ${order.id}`,
    `Name: ${order.customer.fullName}`,
    `Phone: ${order.customer.phone}`,
    `City: ${order.customer.city}`,
    `Address: ${order.customer.address}`,
    `Platform: ${order.platform}`,
    `Order Notes: ${order.customer.orderNotes?.trim() || 'None'}`,
  ].join('\n');
}

export function buildOrderWhatsAppUrl(order: WebsiteOrder): string {
  const phone = normalizePakistanWhatsAppNumber(order.customer.phone);
  return `https://wa.me/${phone}?text=${encodeURIComponent(buildOrderSummaryText(order))}`;
}

export function getOrderStats(orders: WebsiteOrder[]): {
  total: number;
  newCount: number;
  pending: number;
  confirmed: number;
  completed: number;
  cancelled: number;
} {
  return {
    total: orders.length,
    newCount: orders.filter((order) => order.status === 'new').length,
    pending: orders.filter((order) => order.status === 'pending').length,
    confirmed: orders.filter((order) => order.status === 'confirmed').length,
    completed: orders.filter((order) => order.status === 'delivered').length,
    cancelled: orders.filter((order) => order.status === 'cancelled').length,
  };
}
