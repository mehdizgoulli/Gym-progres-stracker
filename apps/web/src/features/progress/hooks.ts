import type { ProgressRange, StrengthTrendQuery } from '@gym/shared';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { PROGRESS_QUERY_KEY } from '@/lib/api/query-keys';

import { fetchRecords, fetchStrengthTrend, fetchTrainedExercises, fetchWeeklyVolume } from './api';

export function useTrainedExercises() {
  return useQuery({
    queryKey: [...PROGRESS_QUERY_KEY, 'exercises'],
    queryFn: ({ signal }) => fetchTrainedExercises(signal),
  });
}

export function useStrengthTrend(query: StrengthTrendQuery) {
  return useQuery({
    queryKey: [...PROGRESS_QUERY_KEY, 'strength', query] as const,
    queryFn: ({ signal }) => fetchStrengthTrend(query, signal),
    // Another period may keep the old chart while loading, another exercise must not.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2].exerciseId === query.exerciseId ? previous : undefined,
  });
}

export function useWeeklyVolume(range: ProgressRange) {
  return useQuery({
    queryKey: [...PROGRESS_QUERY_KEY, 'volume', range],
    queryFn: ({ signal }) => fetchWeeklyVolume(range, signal),
    placeholderData: keepPreviousData,
  });
}

export function useRecords() {
  return useInfiniteQuery({
    queryKey: [...PROGRESS_QUERY_KEY, 'records'],
    queryFn: ({ pageParam, signal }) => fetchRecords(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
