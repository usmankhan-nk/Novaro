import { apiRequest, getAppData, setAppData, subscribeData } from '@/lib/data/store';
import { NewOrderInput, OrderStatus, WebsiteOrder } from '@/types/order';
import { isCloudPersistence, notifyCloudUpdate, StorageService } from './storage-service';

const ORDERS_STORAGE_KEY = 'novaro_orders_data';
const ORDERS_UPDATED_EVENT = 'novaro-orders-updated';

interface OrderSubmissionResult {
  success?: boolean;
  order?: WebsiteOrder;
  error?: string;
}

function readLocalOrders(): WebsiteOrder[] {
  const stored = StorageService.getItem<WebsiteOrder[] | null>(ORDERS_STORAGE_KEY, null);

  if (stored === null) {
    StorageService.setItem(ORDERS_STORAGE_KEY, []);
    return [];
  }

  if (!Array.isArray(stored)) return [];

  return [...stored].sort((a, b) => {
    const aTime = new Date(a.createdAt).getTime();
    const bTime = new Date(b.createdAt).getTime();
    return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime);
  });
}

function writeOrders(orders: WebsiteOrder[]): void {
  StorageService.setItem(ORDERS_STORAGE_KEY, orders);
}

export async function createCloudOrder(input: NewOrderInput): Promise<WebsiteOrder> {
  const result = await apiRequest<OrderSubmissionResult>('/api/store/orders', {
    method: 'POST',
    body: JSON.stringify({ order: input }),
  });

  if (result?.success !== true || !result.order) {
    throw new Error(result?.error || 'The order was not confirmed by the server.');
  }

  setAppData({ orders: [result.order, ...getAppData().orders.filter((order) => order.id !== result.order?.id)] });
  return result.order;
}

export const OrderService = {
  getAll(): WebsiteOrder[] {
    if (isCloudPersistence()) return getAppData().orders;
    return readLocalOrders();
  },

  getById(id: string): WebsiteOrder | null {
    return this.getAll().find((order) => order.id === id) ?? null;
  },

  async create(input: NewOrderInput): Promise<WebsiteOrder> {
    if (isCloudPersistence()) return createCloudOrder(input);

    const all = this.getAll();
    const existing = all.find((order) => order.id === input.submissionId);
    if (existing) return existing;

    const now = new Date().toISOString();
    const order: WebsiteOrder = {
      id: input.submissionId,
      createdAt: now,
      updatedAt: now,
      customer: input.customer,
      platform: input.platform,
      items: input.items,
      subtotal: input.subtotal,
      deliveryCharge: input.deliveryCharge,
      finalTotal: input.finalTotal,
      status: 'new',
      internalNotes: '',
      statusHistory: [{ status: 'new', at: now }],
      receivingDestination: input.receivingDestination,
      message: input.message,
      source: 'website_checkout',
    };

    writeOrders([order, ...all]);
    this.notifyUpdate();
    return order;
  },

  async updateStatus(id: string, status: OrderStatus, note?: string): Promise<WebsiteOrder | null> {
    if (isCloudPersistence()) {
      const body: Record<string, string> = { id, status };
      const trimmedNote = note?.trim();
      if (trimmedNote) body.internalNotes = trimmedNote;
      const updated = await apiRequest<WebsiteOrder>('/api/admin/orders', {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      setAppData({
        orders: getAppData().orders.map((order) => (order.id === id ? updated : order)),
      });
      return updated;
    }

    const all = this.getAll();
    const index = all.findIndex((order) => order.id === id);
    if (index === -1) return null;

    const now = new Date().toISOString();
    const trimmedNote = note?.trim();
    const updated: WebsiteOrder = {
      ...all[index],
      status,
      updatedAt: now,
      statusHistory: [
        ...all[index].statusHistory,
        {
          status,
          at: now,
          ...(trimmedNote ? { note: trimmedNote } : {}),
        },
      ],
    };

    all[index] = updated;
    writeOrders(all);
    this.notifyUpdate();
    return updated;
  },

  async addInternalNote(id: string, note: string): Promise<WebsiteOrder | null> {
    if (isCloudPersistence()) {
      const updated = await apiRequest<WebsiteOrder>('/api/admin/orders', {
        method: 'PATCH',
        body: JSON.stringify({ id, internalNotes: note }),
      });
      setAppData({
        orders: getAppData().orders.map((order) => (order.id === id ? updated : order)),
      });
      return updated;
    }

    const all = this.getAll();
    const index = all.findIndex((order) => order.id === id);
    if (index === -1) return null;

    const now = new Date().toISOString();
    const trimmedNote = note.trim();
    const updated: WebsiteOrder = {
      ...all[index],
      internalNotes: note,
      updatedAt: now,
      statusHistory: trimmedNote
        ? [
            ...all[index].statusHistory,
            {
              status: all[index].status,
              at: now,
              note: trimmedNote,
            },
          ]
        : all[index].statusHistory,
    };

    all[index] = updated;
    writeOrders(all);
    this.notifyUpdate();
    return updated;
  },

  notifyUpdate(): void {
    if (isCloudPersistence()) {
      notifyCloudUpdate();
      return;
    }
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent(ORDERS_UPDATED_EVENT));
  },

  subscribe(callback: (orders: WebsiteOrder[]) => void): () => void {
    if (typeof window === 'undefined') return () => {};

    const handleCustomEvent = () => callback(this.getAll());
    const handleStorageEvent = (event: StorageEvent) => {
      if (!event.key || event.key === ORDERS_STORAGE_KEY) callback(this.getAll());
    };
    const handleDataEvent = () => callback(this.getAll());

    window.addEventListener(ORDERS_UPDATED_EVENT, handleCustomEvent);
    window.addEventListener('storage', handleStorageEvent);
    const unsubscribeData = subscribeData(handleDataEvent);

    return () => {
      window.removeEventListener(ORDERS_UPDATED_EVENT, handleCustomEvent);
      window.removeEventListener('storage', handleStorageEvent);
      unsubscribeData();
    };
  },
};
