import { nutritionGoalStatusSchema } from '@gym/shared';
import type { NutritionGoalStatus } from '@gym/shared';

import { apiClient } from '@/lib/auth/session';

export function fetchNutritionGoal(signal: AbortSignal): Promise<NutritionGoalStatus> {
  return apiClient.request('/nutrition-goals/current', {
    schema: nutritionGoalStatusSchema,
    signal,
  });
}
