import { describe, expect, it } from 'vitest';

import { healthResponseSchema } from './health.js';

describe('healthResponseSchema', () => {
  it('accepts a liveness response without checks', () => {
    expect(healthResponseSchema.parse({ status: 'ok' })).toEqual({ status: 'ok' });
  });

  it('accepts a readiness response with per-dependency checks', () => {
    const body = { status: 'error', checks: { database: 'error' } };
    expect(healthResponseSchema.parse(body)).toEqual(body);
  });

  it('rejects an unknown status', () => {
    expect(healthResponseSchema.safeParse({ status: 'degraded' }).success).toBe(false);
  });
});
