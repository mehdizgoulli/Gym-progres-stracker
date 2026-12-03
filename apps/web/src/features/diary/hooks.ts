import type { FoodInput } from '@gym/shared';
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { retryUnlessClientError } from '@/lib/api/retry';

import {
  addEntries,
  applyMeal,
  deleteEntry,
  deleteMeal,
  fetchDay,
  fetchMeals,
  fetchRecentFoods,
  importFood,
  saveFood,
  saveMeal,
  searchFoods,
  searchOpenFoodFacts,
  updateEntry,
} from './api';

const FIVE_MINUTES_MS = 5 * 60_000;

const diaryKeys = {
  /** Days and recent foods: everything that changes with an entry. */
  log: ['diary', 'log'] as const,
  day: (date: string, friendId?: string) => ['diary', 'log', 'day', date, friendId] as const,
  recent: ['diary', 'log', 'recent'] as const,
  foods: ['diary', 'foods'] as const,
  meals: ['diary', 'meals'] as const,
  openFoodFacts: (search: string) => ['diary', 'open-food-facts', search] as const,
};

export function useDay(date: string, friendId?: string) {
  return useQuery({
    queryKey: diaryKeys.day(date, friendId),
    queryFn: ({ signal }) => fetchDay(date, friendId, signal),
  });
}

export function useRecentFoods() {
  return useQuery({
    queryKey: diaryKeys.recent,
    queryFn: ({ signal }) => fetchRecentFoods(signal),
  });
}

export function useFoodSearch(search: string) {
  return useQuery({
    queryKey: [...diaryKeys.foods, search],
    queryFn: ({ signal }) => searchFoods(search, signal),
    enabled: search !== '',
    placeholderData: keepPreviousData,
  });
}

/** Only with a term the user asked for explicitly: Open Food Facts blocks search-as-you-type. */
export function useOpenFoodFacts(search: string | null) {
  return useQuery({
    queryKey: diaryKeys.openFoodFacts(search ?? ''),
    queryFn: ({ signal }) => searchOpenFoodFacts(search ?? '', signal),
    enabled: search !== null,
    staleTime: FIVE_MINUTES_MS,
    // The API already retries; asking again would only use up the shared budget.
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useMeals() {
  return useInfiniteQuery({
    queryKey: diaryKeys.meals,
    queryFn: ({ pageParam, signal }) => fetchMeals(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: retryUnlessClientError,
  });
}

/** Refreshes the given parts of the diary after a change. */
function useInvalidate(...keys: (readonly string[])[]) {
  const queryClient = useQueryClient();
  return () => Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}

export function useAddEntries() {
  return useMutation({ mutationFn: addEntries, onSuccess: useInvalidate(diaryKeys.log) });
}

export function useUpdateEntry() {
  return useMutation({ mutationFn: updateEntry, onSuccess: useInvalidate(diaryKeys.log) });
}

export function useDeleteEntry() {
  return useMutation({ mutationFn: deleteEntry, onSuccess: useInvalidate(diaryKeys.log) });
}

export function useImportFood() {
  return useMutation({ mutationFn: importFood, onSuccess: useInvalidate(diaryKeys.foods) });
}

/** A corrected food changes every day and saved meal it appears in. */
export function useSaveFood(id: string | undefined) {
  return useMutation({
    mutationFn: (input: FoodInput) => saveFood(id, input),
    onSuccess: useInvalidate(diaryKeys.foods, diaryKeys.log, diaryKeys.meals),
  });
}

export function useSaveMeal() {
  return useMutation({ mutationFn: saveMeal, onSuccess: useInvalidate(diaryKeys.meals) });
}

export function useApplyMeal() {
  return useMutation({ mutationFn: applyMeal, onSuccess: useInvalidate(diaryKeys.log) });
}

export function useDeleteMeal() {
  return useMutation({ mutationFn: deleteMeal, onSuccess: useInvalidate(diaryKeys.meals) });
}
