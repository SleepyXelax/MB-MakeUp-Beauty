// @ts-check
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import { loadEnv } from 'vite';

// Los emuladores locales (localhost) solo se permiten en la CSP si se usan de verdad.
const entorno = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
const emuladores = entorno.PUBLIC_USAR_EMULADORES === 'true' ? ' http://localhost:* http://127.0.0.1:*' : '';

export default defineConfig({
  // Cambiar por el dominio definitivo cuando se compre.
  site: 'https://mbmakeupandbeauty-737b2.web.app',
  trailingSlash: 'always',
  integrations: [vue()],
  // Sin resaltado de código (Shiki usa estilos en línea, incompatibles con la CSP); no hay Markdown con código.
  markdown: { syntaxHighlight: false },
  vite: {
    // Firestore (~580 KB) va en su propio trozo y solo se descarga bajo demanda (ver src/lib/firebase.ts).
    build: { chunkSizeWarningLimit: 700 },
  },
  build: {
    // Sin CSS en línea: así la política de contenido (CSP) no necesita 'unsafe-inline' para estilos.
    inlineStylesheets: 'never',
  },
  security: {
    // Astro calcula los hashes de sus propios scripts y estilos y genera la CSP en cada página (regla 4 del Kit).
    csp: {
      directives: [
        "default-src 'self'",
        // Fotos de tratamientos y catálogo en Cloud Storage de Firebase.
        "img-src 'self' data: blob: https://firebasestorage.googleapis.com",
        "font-src 'self'",
        // Firebase Auth, Firestore y Storage (*.googleapis.com) y las Cloud Functions (*.cloudfunctions.net).
        `connect-src 'self' https://*.googleapis.com https://*.cloudfunctions.net${emuladores}`,
        "form-action 'self'",
        "base-uri 'self'",
        "object-src 'none'",
      ],
    },
  },
});
