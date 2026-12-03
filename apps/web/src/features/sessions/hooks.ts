import type { SaveWorkoutSessionInput } from '@gym/shared';
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { PROGRESS_QUERY_KEY } from '@/lib/api/query-keys';
import { retryUnlessClientError } from '@/lib/api/retry';

import {
  deleteSession,
  fetchLastPerformances,
  fetchSession,
  fetchSessions,
  saveSession,
} from './api';
import type { LastPerformanceFilters } from './api';

const sessionKeys = {
  all: ['sessions'] as const,
  list: ['sessions', 'list'] as const,
  detail: (id: string) => ['sessions', 'detail', id] as const,
  last: (filters: LastPerformanceFilters) => ['sessions', 'last', filters] as const,
};

export function useSessions() {
  return useInfiniteQuery({
    queryKey: sessionKeys.list,
    queryFn: ({ pageParam, signal }) => fetchSessions(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useWorkoutSession(id: string) {
  return useQuery({
    queryKey: sessionKeys.detail(id),
    queryFn: ({ signal }) => fetchSession(id, signal),
    retry: retryUnlessClientError,
  });
}

export function useLastPerformances(filters: LastPerformanceFilters) {
  return useQuery({
    queryKey: sessionKeys.last(filters),
    queryFn: ({ signal }) => fetchLastPerformances(filters, signal),
    enabled: filters.exerciseIds.length > 0 && filters.onOrBefore !== '',
    placeholderData: keepPreviousData,
  });
}

export function useSaveSession(id: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveWorkoutSessionInput) => saveSession(id, input),
    onSuccess: async (session) => {
      // One session can change the records shown on others, so everything is stale.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
        queryClient.invalidateQueries({ queryKey: PROGRESS_QUERY_KEY }),
      ]);
      queryClient.setQueryData(sessionKeys.detail(session.id), session);
    },
  });
}

export function useDeleteSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSession,
    // Not refetched yet: the page of the deleted session is still open and would show an error.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: sessionKeys.all, refetchType: 'none' }),
        queryClient.invalidateQueries({ queryKey: PROGRESS_QUERY_KEY }),
      ]),
  });
}
