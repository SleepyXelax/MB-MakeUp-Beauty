/**
 * Conexión con Firebase (Auth, Firestore, Functions y Storage), solo en el navegador y solo si hay
 * configuración (web/.env). Sin ella la web funciona en «modo demostración» con los datos de ejemplo.
 *
 * El SDK de Firebase pesa ~600 KB: se carga bajo demanda (import dinámico) para que las páginas públicas
 * se abran rápido en el móvil y solo lo descarguen cuando de verdad hace falta.
 */
import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import type { Functions } from 'firebase/functions';
import type { FirebaseStorage } from 'firebase/storage';

/** Misma región que las Cloud Functions (functions/src/config.ts). */
const REGION = 'europe-southwest1';

const config = {
  apiKey: import.meta.env.PUBLIC_FIREBASE_API_KEY,
  authDomain: import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId: import.meta.env.PUBLIC_FIREBASE_APP_ID,
};

export const firebaseActivo = Boolean(config.apiKey && config.projectId);

export interface Servicios {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  functions: Functions;
  storage: FirebaseStorage;
}
let servicios: Promise<Servicios> | null = null;

export function firebase(): Promise<Servicios> {
  if (!firebaseActivo) return Promise.reject(new Error('Firebase no está configurado (modo demostración).'));
  servicios ??= (async () => {
    const [{ initializeApp }, a, f, fn, s] = await Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/firestore'),
      import('firebase/functions'),
      import('firebase/storage'),
    ]);
    const app = initializeApp(config);
    const r: Servicios = { app, auth: a.getAuth(app), db: f.getFirestore(app), functions: fn.getFunctions(app, REGION), storage: s.getStorage(app) };
    if (import.meta.env.PUBLIC_USAR_EMULADORES === 'true') {
      a.connectAuthEmulator(r.auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      f.connectFirestoreEmulator(r.db, '127.0.0.1', 8080);
      fn.connectFunctionsEmulator(r.functions, '127.0.0.1', 5001);
      s.connectStorageEmulator(r.storage, '127.0.0.1', 9199);
    }
    return r;
  })();
  return servicios;
}
