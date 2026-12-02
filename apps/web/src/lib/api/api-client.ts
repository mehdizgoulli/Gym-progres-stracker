import { problemDetailsSchema } from '@gym/shared';
import type { z } from 'zod';

import { ApiError } from './api-error';

export const API_BASE_PATH = '/api/v1';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequestOptions<TSchema extends z.ZodType> {
  method?: HttpMethod;
  body?: unknown;
  /** Response schema from @gym/shared. The response is parsed, never trusted blindly. */
  schema: TSchema;
  signal?: AbortSignal;
}

/** What the client needs from the session; implemented by SessionManager. */
export interface RequestAuth {
  getAccessToken(): string | null;
  /** Gets a new access token, or null if the session has ended. */
  refreshAccessToken(): Promise<string | null>;
}

export interface ApiClient {
  request<TSchema extends z.ZodType>(
    path: string,
    options: ApiRequestOptions<TSchema>,
  ): Promise<z.output<TSchema>>;
}

const UNAUTHORIZED = 401;

export function createApiClient(
  auth?: RequestAuth,
  fetchImpl: typeof fetch = (...args) => fetch(...args),
): ApiClient {
  return {
    async request(path, { method = 'GET', body, schema, signal }) {
      const send = (token: string | null) => {
        const headers = new Headers({ Accept: 'application/json' });
        if (token !== null) headers.set('Authorization', `Bearer ${token}`);
        if (body !== undefined) headers.set('Content-Type', 'application/json');
        return fetchImpl(`${API_BASE_PATH}${path}`, {
          method,
          headers,
          credentials: 'same-origin',
          // Lets a token rotation finish, and its cookie be stored, if the page is being left.
          keepalive: true,
          body: body === undefined ? null : JSON.stringify(body),
          signal: signal ?? null,
        });
      };

      const token = auth?.getAccessToken() ?? null;
      let response = await send(token);
      if (response.status === UNAUTHORIZED && auth && token !== null) {
        const renewed = await auth.refreshAccessToken();
        if (renewed !== null) response = await send(renewed);
      }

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
