import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { fetchExercises } from './api';
import type { ExerciseFilters } from './api';

const exerciseKeys = {
  all: ['exercises'] as const,
  list: (filters: ExerciseFilters) => [...exerciseKeys.all, 'list', filters] as const,
};

export function useExercises(filters: ExerciseFilters) {
  return useInfiniteQuery({
    queryKey: exerciseKeys.list(filters),
    queryFn: ({ pageParam, signal }) => fetchExercises(filters, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });
}

export function useInvalidateExercises() {
  const queryClient = useQueryClient();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: exerciseKeys.all }),
    [queryClient],
  );
}
