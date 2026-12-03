import { nutritionGoalStatusSchema } from '@gym/shared';
import type { NutritionGoalStatus } from '@gym/shared';

import { toQueryString } from '@/lib/api/query-string';
import { apiClient } from '@/lib/auth/session';

/** The goal in force on a day; today when left out. */
export function fetchNutritionGoal(
  date: string | undefined,
  signal: AbortSignal,
): Promise<NutritionGoalStatus> {
  return apiClient.request(`/nutrition-goals/current${toQueryString({ date })}`, {
    schema: nutritionGoalStatusSchema,
    signal,
  });
}
