import { defineConfig } from 'vitest/config';

// Pruebas de las reglas de Firestore y Storage contra el emulador (pnpm test:reglas).
export default defineConfig({
  test: { include: ['pruebas/reglas/**/*.test.ts'], testTimeout: 20000, fileParallelism: false },
});
