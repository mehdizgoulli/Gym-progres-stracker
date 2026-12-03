import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // SWC emits decorator metadata, which Nest's DI relies on (esbuild does not).
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    include: ['src/**/*.spec.ts'],
    setupFiles: ['reflect-metadata'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.spec.ts',
        'src/generated/**',
        'src/main.ts',
        'src/bootstrap.ts',
        'src/**/*.module.ts',
        // Thin HTTP/DB adapters: covered by the Testcontainers integration suite instead.
        'src/**/*.controller.ts',
        'src/prisma/prisma.service.ts',
        'src/**/*.repository.ts',
        'src/**/*.mapper.ts',
        'src/modules/workout-sessions/rebuild-records.ts',
        'src/**/*.guard.ts',
        'src/**/*.decorator.ts',
        'src/modules/auth/refresh-cookie.ts',
        'src/cli/create-invite.ts',
        'src/cli/seed-demo.ts',
      ],
      thresholds: { lines: 70, branches: 70, functions: 70, statements: 70 },
    },
  },
});
