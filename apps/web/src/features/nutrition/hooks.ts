import { useQuery } from '@tanstack/react-query';

import { NUTRITION_QUERY_KEY } from '@/lib/api/query-keys';

import { fetchNutritionGoal } from './api';

export function useNutritionGoal(date?: string) {
  return useQuery({
    queryKey: [...NUTRITION_QUERY_KEY, 'goal', date],
    queryFn: ({ signal }) => fetchNutritionGoal(date, signal),
  });
}
