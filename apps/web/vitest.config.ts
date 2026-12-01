import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.spec.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/lib/**/*.ts', 'src/features/**/api.ts'],
      exclude: ['src/**/*.spec.{ts,tsx}'],
      thresholds: { lines: 70, branches: 70, functions: 70, statements: 70 },
    },
  },
});
