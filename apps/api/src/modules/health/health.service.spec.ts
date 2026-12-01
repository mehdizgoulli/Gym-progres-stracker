import { describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../../prisma/prisma.service.js';

import { HealthService } from './health.service.js';

const prismaWith = (queryRaw: () => Promise<unknown>) =>
  ({ $queryRaw: vi.fn(queryRaw) }) as unknown as PrismaService;

describe('HealthService.readiness', () => {
  it('reports ok when the database answers', async () => {
    const service = new HealthService(prismaWith(() => Promise.resolve([{ '?column?': 1 }])));
    await expect(service.readiness()).resolves.toEqual({
      status: 'ok',
      checks: { database: 'ok' },
    });
  });

  it('reports error when the database is unreachable', async () => {
    const service = new HealthService(prismaWith(() => Promise.reject(new Error('ECONNREFUSED'))));
    await expect(service.readiness()).resolves.toEqual({
      status: 'error',
      checks: { database: 'error' },
    });
  });
});
