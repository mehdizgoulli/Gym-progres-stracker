import { problemDetailsSchema } from '@gym/shared';
import type { z } from 'zod';

import { ApiError } from './api-error';

export const API_BASE_PATH = '/api/v1';

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface ApiRequestOptions<TSchema extends z.ZodType> {
  method?: HttpMethod;
  body?: unknown;
  /** Response schema from @gym/shared. The response is parsed, never trusted blindly. */
  schema: TSchema;
  signal?: AbortSignal;
}

/** Supplies the in-memory access token (wired by the auth provider in Sprint 1). */
export type AccessTokenProvider = () => string | null;

export interface ApiClient {
  request<TSchema extends z.ZodType>(
    path: string,
    options: ApiRequestOptions<TSchema>,
  ): Promise<z.output<TSchema>>;
}

export function createApiClient(
  getAccessToken: AccessTokenProvider = () => null,
  fetchImpl: typeof fetch = (...args) => fetch(...args),
): ApiClient {
  return {
    async request(path, { method = 'GET', body, schema, signal }) {
      const headers = new Headers({ Accept: 'application/json' });
      const token = getAccessToken();
      if (token !== null) headers.set('Authorization', `Bearer ${token}`);
      if (body !== undefined) headers.set('Content-Type', 'application/json');

      const response = await fetchImpl(`${API_BASE_PATH}${path}`, {
        method,
        headers,
        credentials: 'same-origin',
        body: body === undefined ? null : JSON.stringify(body),
        signal: signal ?? null,
      });

      const payload: unknown = await readJson(response);
      if (!response.ok) throw toApiError(response, payload);
      return schema.parse(payload);
    },
  };
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text === '') return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function toApiError(response: Response, payload: unknown): ApiError {
  const parsed = problemDetailsSchema.safeParse(payload);
  if (parsed.success) return new ApiError(parsed.data);
  return new ApiError({
    type: 'about:blank',
    title: response.statusText || 'Request failed',
    status: response.status,
  });
}

export const apiClient = createApiClient();
