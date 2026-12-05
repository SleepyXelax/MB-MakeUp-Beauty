/**
 * Conexión con Firebase (Auth, Firestore, Functions y Storage), solo en el navegador y solo si hay
 * configuración. Con PUBLIC_FIREBASE_DESACTIVADO=true funciona en «modo demostración» con los datos de ejemplo.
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

/**
 * Configuración web del proyecto mbmakeupandbeauty-737b2 (Consola → Configuración → Tus apps → «MB web»).
 * No es secreta: Firebase la publica en cada web y la seguridad está en las reglas y las functions.
 * Se puede sustituir con web/.env (p. ej. para un proyecto de pruebas). PUBLIC_FIREBASE_DESACTIVADO=true
 * fuerza el «modo demostración» (datos ficticios, sin backend).
 */
const PRODUCCION = {
  apiKey: 'AIzaSyA_YbWQJeWJRuoF8O4ECyugcSgKshdq17k',
  authDomain: 'mbmakeupandbeauty-737b2.firebaseapp.com',
  projectId: 'mbmakeupandbeauty-737b2',
  storageBucket: 'mbmakeupandbeauty-737b2.firebasestorage.app',
  appId: '1:125918788288:web:d2e7984747c1253f44cb25',
};
const env = import.meta.env;
const config =
  env.PUBLIC_FIREBASE_DESACTIVADO === 'true'
    ? { apiKey: '', authDomain: '', projectId: '', storageBucket: '', appId: '' }
    : {
        apiKey: env.PUBLIC_FIREBASE_API_KEY || PRODUCCION.apiKey,
        authDomain: env.PUBLIC_FIREBASE_AUTH_DOMAIN || PRODUCCION.authDomain,
        projectId: env.PUBLIC_FIREBASE_PROJECT_ID || PRODUCCION.projectId,
        storageBucket: env.PUBLIC_FIREBASE_STORAGE_BUCKET || PRODUCCION.storageBucket,
        appId: env.PUBLIC_FIREBASE_APP_ID || PRODUCCION.appId,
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
    const r: Servicios = { app, // initializeAuth sin «popupRedirectResolver»: solo correo y contraseña. getAuth() cargaría además
      // apis.google.com (para inicios con ventana emergente), que la CSP no permite ni necesitamos.
      auth: a.initializeAuth(app, { persistence: [a.indexedDBLocalPersistence, a.browserLocalPersistence] }), db: f.getFirestore(app), functions: fn.getFunctions(app, REGION), storage: s.getStorage(app) };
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
