import { Product } from './product';
import { Category } from './category';
import { StoreSettings } from './settings';
import { WebsiteOrder } from './order';

export interface IncomingPlatformMessage {
  id: string;
  platform: 'whatsapp' | 'instagram';
  direction: 'incoming';
  externalId?: string;
  from: string;
  to?: string;
  text: string;
  receivedAt: string;
  raw?: Record<string, unknown>;
  status: 'received' | 'replied' | 'archived';
}

export interface StoreSnapshot {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  orders: WebsiteOrder[];
  messages: IncomingPlatformMessage[];
  updatedAt: string;
}

export interface ServerStoreStatus {
  serverStoreEnabled: boolean;
  serverAuthEnabled: boolean;
  metaWebhooksEnabled: boolean;
}
