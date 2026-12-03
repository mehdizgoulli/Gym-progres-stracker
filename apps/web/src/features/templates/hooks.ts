import type { CreateWorkoutTemplateInput } from '@gym/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { HOME_QUERY_KEY } from '@/lib/api/query-keys';
import { retryUnlessClientError } from '@/lib/api/retry';

import {
  deleteTemplate,
  fetchNextWorkout,
  fetchTemplate,
  fetchTemplates,
  saveTemplate,
} from './api';

const templateKeys = {
  list: ['templates', 'list'] as const,
  detail: (id: string) => ['templates', 'detail', id] as const,
};

export function useTemplates() {
  return useInfiniteQuery({
    queryKey: templateKeys.list,
    queryFn: ({ pageParam, signal }) => fetchTemplates(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useNextWorkout() {
  return useQuery({
    queryKey: [...HOME_QUERY_KEY, 'next-workout'],
    queryFn: ({ signal }) => fetchNextWorkout(signal),
  });
}

/** Templates show up in their list, and as the next workout on the home page. */
function useInvalidateTemplates() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: templateKeys.list }),
      queryClient.invalidateQueries({ queryKey: HOME_QUERY_KEY }),
    ]);
}

export function useTemplate(id: string) {
  return useQuery({
    queryKey: templateKeys.detail(id),
    queryFn: ({ signal }) => fetchTemplate(id, signal),
    retry: retryUnlessClientError,
  });
}

export function useSaveTemplate(id: string | undefined) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTemplates();
  return useMutation({
    mutationFn: (input: CreateWorkoutTemplateInput) => saveTemplate(id, input),
    onSuccess: (template) => {
      toast.success('Template saved');
      queryClient.setQueryData(templateKeys.detail(template.id), template);
      return invalidate();
    },
  });
}

export function useDeleteTemplate() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTemplates();
  return useMutation({
    mutationFn: deleteTemplate,
    onSuccess: (_result, id) => {
      toast.success('Template deleted');
      queryClient.removeQueries({ queryKey: templateKeys.detail(id) });
      return invalidate();
    },
  });
}
