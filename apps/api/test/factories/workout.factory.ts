import { exerciseSchema, workoutTemplateSchema } from '@gym/shared';
import type { Exercise, WorkoutTemplate } from '@gym/shared';

import type { UserApi } from '../support/http.js';

let sequence = 0;

export function exerciseBody(overrides: Record<string, unknown> = {}) {
  sequence += 1;
  return {
    name: `Custom exercise ${sequence}`,
    muscleGroup: 'BACK',
    loadType: 'EXTERNAL',
    ...overrides,
  };
}

export async function createExercise(
  api: UserApi,
  overrides: Record<string, unknown> = {},
): Promise<Exercise> {
  const res = await api.post('/exercises').send(exerciseBody(overrides)).expect(201);
  return exerciseSchema.parse(res.body);
}

export const templateItem = (exerciseId: string, targetSets = 3, targetReps = 8) => ({
  exerciseId,
  targetSets,
  targetReps,
});

export async function createTemplate(
  api: UserApi,
  exerciseIds: string[],
  name = 'Push day',
): Promise<WorkoutTemplate> {
  const exercises = exerciseIds.map((id) => templateItem(id));
  const res = await api.post('/workout-templates').send({ name, exercises }).expect(201);
  return workoutTemplateSchema.parse(res.body);
}
