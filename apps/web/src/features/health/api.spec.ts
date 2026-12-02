import { describe, expect, it, vi } from 'vitest';

import type { ApiClient } from '@/lib/api/api-client';

import { fetchReadiness } from './api';

describe('fetchReadiness', () => {
  it('requests the readiness endpoint', async () => {
    const request = vi.fn().mockResolvedValue({ status: 'ok' });
    const client = { request } as unknown as ApiClient;

    await expect(fetchReadiness(undefined, client)).resolves.toEqual({ status: 'ok' });
    expect(request).toHaveBeenCalledWith(
      '/health/ready',
      expect.objectContaining({ schema: expect.anything() as unknown }),
    );
  });
});
