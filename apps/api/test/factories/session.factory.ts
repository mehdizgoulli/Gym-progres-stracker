import { workoutSessionSchema } from '@gym/shared';
import type { WorkoutSession } from '@gym/shared';

import type { UserApi } from '../support/http.js';

export type SetTuple = [weightKg: number, reps: number];

export const exerciseLog = (exerciseId: string, ...sets: SetTuple[]) => ({
  exerciseId,
  sets: sets.map(([weightKg, reps]) => ({ weightKg, reps })),
});

export function sessionBody(
  exercises: object[],
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return { date: '2026-11-02', name: 'Push day', exercises, ...overrides };
}

export async function logSession(
  api: UserApi,
  date: string,
  ...exercises: object[]
): Promise<WorkoutSession> {
  const body = sessionBody(exercises, { date });
  const res = await api.post('/workout-sessions').send(body).expect(201);
  return workoutSessionSchema.parse(res.body);
}
