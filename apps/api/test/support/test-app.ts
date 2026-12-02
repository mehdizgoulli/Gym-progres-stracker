import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { inject } from 'vitest';

import { createApp } from '../../src/bootstrap.js';

export const TEST_ORIGIN = 'http://localhost:3000';

/** Boots the real application against the Testcontainers database. */
export async function createTestApp(): Promise<NestFastifyApplication> {
  process.env.NODE_ENV = 'test';
  process.env.LOG_LEVEL = 'silent';
  process.env.DATABASE_URL = inject('databaseUrl');
  process.env.CORS_ORIGINS = TEST_ORIGIN;

  const app = await createApp();
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}
