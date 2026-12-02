import { healthResponseSchema } from '@gym/shared';
import type { HealthResponse } from '@gym/shared';

import { apiClient } from '@/lib/api/api-client';
import type { ApiClient } from '@/lib/api/api-client';

export function fetchReadiness(
  signal?: AbortSignal,
  client: ApiClient = apiClient,
): Promise<HealthResponse> {
  return client.request('/health/ready', {
    schema: healthResponseSchema,
    ...(signal ? { signal } : {}),
  });
}
