import type { Exercise } from '@gym/shared';

import type { Prisma } from '../../generated/prisma/client.js';

export const exerciseSelect = {
  id: true,
  ownerId: true,
  name: true,
  muscleGroup: true,
  loadType: true,
} satisfies Prisma.ExerciseSelect;

export type ExerciseRow = Prisma.ExerciseGetPayload<{ select: typeof exerciseSelect }>;

export function toExercise({ ownerId, ...exercise }: ExerciseRow): Exercise {
  return { ...exercise, isCustom: ownerId !== null };
}
