import {
  getServerDataMode,
  isCloudinaryConfigured,
  isFirebaseAdminConfigured,
  isMetaWebhookConfigured,
} from '@/lib/env';
import { errorResponse } from './responses';

export interface ServerCapabilities {
  dataMode: ReturnType<typeof getServerDataMode>;
  firebaseConfigured: boolean;
  cloudinaryConfigured: boolean;
  serverAuthEnabled: boolean;
}

export function getServerCapabilities(): ServerCapabilities {
  const firebaseConfigured = isFirebaseAdminConfigured();
  return {
    dataMode: getServerDataMode(),
    firebaseConfigured,
    cloudinaryConfigured: isCloudinaryConfigured(),
    serverAuthEnabled: firebaseConfigured,
  };
}

export function isCloudMode(): boolean {
  return getServerDataMode() === 'cloud';
}

export function isMetaEnabled(): boolean {
  return isMetaWebhookConfigured();
}

export function cloudUnavailableResponse() {
  return errorResponse('Cloud data storage is not configured.', 503);
}
