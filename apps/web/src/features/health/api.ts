import { healthResponseSchema } from '@gym/shared';
import type { HealthResponse } from '@gym/shared';

import type { ApiClient } from '@/lib/api/api-client';
import { apiClient } from '@/lib/auth/session';

export function fetchReadiness(
  signal?: AbortSignal,
  client: ApiClient = apiClient,
): Promise<HealthResponse> {
  return client.request('/health/ready', {
    schema: healthResponseSchema,
    ...(signal ? { signal } : {}),
  });
}
