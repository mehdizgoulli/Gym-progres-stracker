import type { BodyMetric, BodyMetricTrendQuery, BodyMetricType } from '@gym/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { NUTRITION_QUERY_KEY } from '@/lib/api/query-keys';
import { errorMessage } from '@/lib/form-errors';
import { formatDate } from '@/lib/format-date';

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

/** Takes no confirmation, because the message offers to put the value back. */
export function useDeleteMetric() {
  const invalidate = useInvalidateMetrics();
  return useMutation({
    mutationFn: (metric: BodyMetric) => deleteMetric(metric.id),
    onSuccess: (_result, { date, type, value }) => {
      const putBack = async () => {
        try {
          await saveBodyMetrics({ date, metrics: [{ type, value }] });
          await invalidate();
        } catch (error) {
          toast.error(errorMessage(error));
        }
      };
      toast.success(`Value of ${formatDate(date)} deleted`, {
        action: { label: 'Undo', onClick: () => void putBack() },
      });
      return invalidate();
    },
  });
}
