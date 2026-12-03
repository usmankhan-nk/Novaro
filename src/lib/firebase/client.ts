import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { isFirebaseClientConfigured } from '@/lib/env';

let app: FirebaseApp | null = null;

function getClientApp(): FirebaseApp | null {
  if (!isFirebaseClientConfigured()) return null;
  if (app) return app;
  app = getApps().length ? getApp() : initializeApp({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  });
  return app;
}

export function getFirebaseAuth(): Auth | null {
  const clientApp = getClientApp();
  return clientApp ? getAuth(clientApp) : null;
}

export function getFirestoreClient(): Firestore | null {
  const clientApp = getClientApp();
  return clientApp ? getFirestore(clientApp) : null;
}

export function getFirebaseStorageClient(): FirebaseStorage | null {
  const clientApp = getClientApp();
  return clientApp ? getStorage(clientApp) : null;
}

export { isFirebaseClientConfigured };
