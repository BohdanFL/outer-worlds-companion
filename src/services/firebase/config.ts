import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const PARTY_EMAIL =
  (import.meta.env.VITE_PARTY_EMAIL as string | undefined) ||
  'party@outer-worlds.local';

export const GM_EMAIL =
  (import.meta.env.VITE_GM_EMAIL as string | undefined)?.trim().toLowerCase() ||
  'gm@outer-worlds.local';

export const DEV_EMAIL =
  (import.meta.env.VITE_DEV_EMAIL as string | undefined)?.trim().toLowerCase() ||
  '';

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
);

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  authInstance = getAuth(app);
  void setPersistence(authInstance, browserLocalPersistence);
  dbInstance = getFirestore(app);
}

export const auth = authInstance;
export const db = dbInstance;
