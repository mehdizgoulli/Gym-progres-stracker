import type { ProgressRange, StrengthTrendQuery } from '@gym/shared';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { PROGRESS_QUERY_KEY } from '@/lib/api/query-keys';

import {
  fetchBests,
  fetchRecords,
  fetchStrengthTrend,
  fetchTrainedExercises,
  fetchWeeklyVolume,
} from './api';

/** Bests from before the workout; a live workout adds its own sets on top. */
export function useBests(exerciseIds: string[]) {
  return useQuery({
    queryKey: [...PROGRESS_QUERY_KEY, 'bests', [...exerciseIds].sort()],
    queryFn: ({ signal }) => fetchBests(exerciseIds, signal),
    enabled: exerciseIds.length > 0,
    staleTime: Infinity,
  });
}

export function useTrainedExercises(friendId?: string) {
  return useQuery({
    queryKey: [...PROGRESS_QUERY_KEY, 'exercises', friendId],
    queryFn: ({ signal }) => fetchTrainedExercises(friendId, signal),
  });
}

export function useStrengthTrend(query: StrengthTrendQuery, friendId?: string) {
  return useQuery({
    queryKey: [...PROGRESS_QUERY_KEY, 'strength', query, friendId] as const,
    queryFn: ({ signal }) => fetchStrengthTrend(query, friendId, signal),
    // Another period may keep the old chart while loading, another exercise must not.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2].exerciseId === query.exerciseId &&
      previousQuery.queryKey[3] === friendId
        ? previous
        : undefined,
  });
}

export function useWeeklyVolume(range: ProgressRange, friendId?: string) {
  return useQuery({
    queryKey: [...PROGRESS_QUERY_KEY, 'volume', range, friendId] as const,
    queryFn: ({ signal }) => fetchWeeklyVolume(range, friendId, signal),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[3] === friendId ? previous : undefined,
  });
}

export function useRecords(friendId?: string) {
  return useInfiniteQuery({
    queryKey: [...PROGRESS_QUERY_KEY, 'records', friendId],
    queryFn: ({ pageParam, signal }) => fetchRecords(pageParam, friendId, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
