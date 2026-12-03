import type { BodyMetricTrendQuery, BodyMetricType } from '@gym/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  deleteMetric,
  fetchLatestMetrics,
  fetchMetricTrend,
  fetchMetrics,
  saveBodyMetrics,
} from './api';

const bodyKeys = {
  all: ['body'] as const,
  latest: ['body', 'latest'] as const,
  list: (type: BodyMetricType) => ['body', 'list', type] as const,
  trend: (query: BodyMetricTrendQuery) => ['body', 'trend', query] as const,
};

export function useLatestMetrics() {
  return useQuery({
    queryKey: bodyKeys.latest,
    queryFn: ({ signal }) => fetchLatestMetrics(signal),
  });
}

export function useMetrics(type: BodyMetricType) {
  return useInfiniteQuery({
    queryKey: bodyKeys.list(type),
    queryFn: ({ pageParam, signal }) => fetchMetrics(type, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useMetricTrend(query: BodyMetricTrendQuery) {
  return useQuery({
    queryKey: bodyKeys.trend(query),
    queryFn: ({ signal }) => fetchMetricTrend(query, signal),
    // Another period may keep the old chart while loading, another type must not: wrong unit.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2].type === query.type ? previous : undefined,
  });
}

export function useSaveMetrics() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveBodyMetrics,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bodyKeys.all }),
  });
}

export function useDeleteMetric() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteMetric,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bodyKeys.all }),
  });
}
