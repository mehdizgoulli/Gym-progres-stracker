import type { BodyMetricTrendQuery, BodyMetricType } from '@gym/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { NUTRITION_QUERY_KEY } from '@/lib/api/query-keys';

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
  trend: (query: BodyMetricTrendQuery, friendId?: string) =>
    ['body', 'trend', query, friendId] as const,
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

export function useMetricTrend(query: BodyMetricTrendQuery, friendId?: string) {
  return useQuery({
    queryKey: bodyKeys.trend(query, friendId),
    queryFn: ({ signal }) => fetchMetricTrend(query, friendId, signal),
    // Another period may keep the old chart while loading, another type must not: wrong unit.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2].type === query.type && previousQuery.queryKey[3] === friendId
        ? previous
        : undefined,
  });
}

function useInvalidateMetrics() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: bodyKeys.all }),
      queryClient.invalidateQueries({ queryKey: NUTRITION_QUERY_KEY }),
    ]);
}

export function useSaveMetrics() {
  return useMutation({ mutationFn: saveBodyMetrics, onSuccess: useInvalidateMetrics() });
}

export function useDeleteMetric() {
  return useMutation({ mutationFn: deleteMetric, onSuccess: useInvalidateMetrics() });
}
