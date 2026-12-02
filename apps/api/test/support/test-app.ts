import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ThrottlerStorage } from '@nestjs/throttler';
import { inject } from 'vitest';

import { createApp } from '../../src/bootstrap.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

export const TEST_ORIGIN = 'http://localhost:3000';
export const TEST_JWT_SECRET = 'integration-test-secret-integration-test';

/** Boots the real application against the Testcontainers database. */
export async function createTestApp(): Promise<NestFastifyApplication> {
  process.env.NODE_ENV = 'test';
  process.env.LOG_LEVEL = 'silent';
  process.env.DATABASE_URL = inject('databaseUrl');
  process.env.CORS_ORIGINS = TEST_ORIGIN;
  process.env.JWT_ACCESS_SECRET = TEST_JWT_SECRET;

  const app = await createApp();
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}

/** Clean database and rate-limit counters, so tests are independent of order. */
export async function resetState(app: NestFastifyApplication): Promise<void> {
  const prisma = app.get(PrismaService);
  await prisma.$transaction([
    prisma.authEvent.deleteMany(),
    prisma.inviteCode.deleteMany(),
    prisma.user.deleteMany(),
  ]);
  // The library has no public reset and `storage.clear()` leaves its internal hit list behind.
  const throttler = app.get<{ evictIdleRecords(now: number): void }>(ThrottlerStorage);
  throttler.evictIdleRecords(Infinity);
}
