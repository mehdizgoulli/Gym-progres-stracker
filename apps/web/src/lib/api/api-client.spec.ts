import { healthResponseSchema } from '@gym/shared';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createApiClient } from './api-client';
import { ApiError } from './api-error';

function jsonResponse(status: number, body: unknown, contentType = 'application/json') {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': contentType } });
}

function authWith(token: string | null, renewed: string | null = null) {
  return {
    getAccessToken: () => token,
    refreshAccessToken: vi.fn().mockResolvedValue(renewed),
  };
}

const bearerOf = (init: RequestInit | undefined) => new Headers(init?.headers).get('Authorization');

describe('apiClient.request', () => {
  it('renews an expired token and retries exactly once', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(() => Promise.resolve(new Response(null, { status: 401 })));
    const auth = authWith('old', 'new');

    const request = createApiClient(auth, fetchMock).request('/x', { schema: z.object({}) });

    await expect(request).rejects.toMatchObject({ status: 401 });
    expect(auth.refreshAccessToken).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls.map(([, init]) => bearerOf(init))).toEqual([
      'Bearer old',
      'Bearer new',
    ]);
  });

  it.each([
    ['the session has ended', authWith('old', null), 1],
    ['there was no token to renew', authWith(null, 'new'), 0],
  ])('does not retry when %s', async (_name, auth, refreshes) => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 401 }));
    const request = createApiClient(auth, fetchMock).request('/x', { schema: z.object({}) });

    await expect(request).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(auth.refreshAccessToken).toHaveBeenCalledTimes(refreshes);
  });

  it('prefixes the path and parses the response with the given schema', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(200, { status: 'ok', extra: 1 }));
    const client = createApiClient(undefined, fetchMock);

    await expect(client.request('/health', { schema: healthResponseSchema })).resolves.toEqual({
      status: 'ok',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/health',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('sends the bearer token and JSON body', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(200, {}));
    const client = createApiClient(authWith('token-1'), fetchMock);

    await client.request('/things', { method: 'POST', body: { a: 1 }, schema: z.object({}) });

    const init = fetchMock.mock.calls[0]?.[1];
    const headers = new Headers(init?.headers);
    expect(headers.get('Authorization')).toBe('Bearer token-1');
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(init?.body).toBe('{"a":1}');
  });

  it('throws an ApiError carrying the problem details', async () => {
    const problem = {
      type: 'about:blank',
      title: 'Validation Failed',
      status: 400,
      errors: [{ path: 'reps', message: 'Too big' }],
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(400, problem, 'application/problem+json'));
    const client = createApiClient(undefined, fetchMock);

    const error = await client.request('/x', { schema: z.object({}) }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(400);
    expect((error as ApiError).problem.errors).toEqual(problem.errors);
  });

  it('falls back to a generic ApiError for non-problem error bodies', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));
    const client = createApiClient(undefined, fetchMock);

    const error = await client.request('/x', { schema: z.object({}) }).catch((e: unknown) => e);
    expect((error as ApiError).status).toBe(502);
  });

  it('rejects a response that does not match the schema', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(200, { status: 'weird' }));
    const client = createApiClient(undefined, fetchMock);

    await expect(client.request('/health', { schema: healthResponseSchema })).rejects.toThrow();
  });
});
