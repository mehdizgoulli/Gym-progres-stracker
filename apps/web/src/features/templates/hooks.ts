import type { CreateWorkoutTemplateInput } from '@gym/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { retryUnlessClientError } from '@/lib/api/retry';

import { deleteTemplate, fetchTemplate, fetchTemplates, saveTemplate } from './api';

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

export function useTemplate(id: string) {
  return useQuery({
    queryKey: templateKeys.detail(id),
    queryFn: ({ signal }) => fetchTemplate(id, signal),
    retry: retryUnlessClientError,
  });
}

export function useSaveTemplate(id: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWorkoutTemplateInput) => saveTemplate(id, input),
    onSuccess: (template) => {
      queryClient.setQueryData(templateKeys.detail(template.id), template);
      return queryClient.invalidateQueries({ queryKey: templateKeys.list });
    },
  });
}

export function useDeleteTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTemplate,
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: templateKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: templateKeys.list });
    },
  });
}
