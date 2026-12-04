import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const ruta = (r: string) => fileURLToPath(new URL(r, import.meta.url));

// Pruebas unitarias (sin emulador). Las de reglas de Firestore van aparte: pnpm test:reglas.
export default defineConfig({
  resolve: {
    alias: {
      '@mb/modelo': ruta('./modelo/src/index.ts'),
      '@kit/nucleo': ruta('./paquetes/nucleo/src/index.ts'),
    },
  },
  test: { include: ['paquetes/**/*.test.ts', 'modelo/src/**/*.test.ts', 'web/src/**/*.test.ts', 'functions/src/**/*.test.ts'] },
});
