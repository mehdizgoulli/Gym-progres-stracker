import { exerciseSchema, pageSchema } from '@gym/shared';
import type { CreateExerciseInput, Exercise, MuscleGroup, Page } from '@gym/shared';

import { toQueryString } from '@/lib/api/query-string';
import { apiClient } from '@/lib/auth/session';

export interface ExerciseFilters {
  search: string;
  muscleGroup: MuscleGroup | undefined;
}

const exercisePageSchema = pageSchema(exerciseSchema);

export function fetchExercises(
  filters: ExerciseFilters,
  cursor: string | undefined,
  signal: AbortSignal,
): Promise<Page<Exercise>> {
  return apiClient.request(`/exercises${toQueryString({ ...filters, cursor })}`, {
    schema: exercisePageSchema,
    signal,
  });
}

export function createExercise(input: CreateExerciseInput): Promise<Exercise> {
  return apiClient.request('/exercises', { method: 'POST', body: input, schema: exerciseSchema });
}
