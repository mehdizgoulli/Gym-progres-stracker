import { bodyMetricSchema, bodyMetricTrendSchema, pageSchema } from '@gym/shared';
import type {
  BodyMetric,
  BodyMetricTrend,
  BodyMetricTrendQuery,
  BodyMetricType,
  Page,
  SaveBodyMetricsInput,
} from '@gym/shared';
import { z } from 'zod';

import { toQueryString } from '@/lib/api/query-string';
import { apiClient } from '@/lib/auth/session';

const PATH = '/body-metrics';
const metricListSchema = z.array(bodyMetricSchema);
const metricPageSchema = pageSchema(bodyMetricSchema);

export function saveBodyMetrics(input: SaveBodyMetricsInput): Promise<BodyMetric[]> {
  return apiClient.request(PATH, { method: 'PUT', body: input, schema: metricListSchema });
}

export function fetchLatestMetrics(signal: AbortSignal): Promise<BodyMetric[]> {
  return apiClient.request(`${PATH}/latest`, { schema: metricListSchema, signal });
}

export function fetchMetrics(
  type: BodyMetricType,
  cursor: string | undefined,
  signal: AbortSignal,
): Promise<Page<BodyMetric>> {
  return apiClient.request(`${PATH}${toQueryString({ type, cursor })}`, {
    schema: metricPageSchema,
    signal,
  });
}

export function fetchMetricTrend(
  query: BodyMetricTrendQuery,
  signal: AbortSignal,
): Promise<BodyMetricTrend> {
  return apiClient.request(`${PATH}/trend${toQueryString({ ...query })}`, {
    schema: bodyMetricTrendSchema,
    signal,
  });
}

export function deleteMetric(id: string): Promise<undefined> {
  return apiClient.request(`${PATH}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: z.undefined(),
  });
}
