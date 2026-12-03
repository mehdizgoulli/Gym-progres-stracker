import { z } from 'zod';

import { paginationQuerySchema } from './common.js';

export const muscleGroupSchema = z.enum([
  'CHEST',
  'BACK',
  'SHOULDERS',
  'BICEPS',
  'TRICEPS',
  'FOREARMS',
  'CORE',
  'QUADS',
  'HAMSTRINGS',
  'GLUTES',
  'CALVES',
]);
export type MuscleGroup = z.infer<typeof muscleGroupSchema>;

/** BODYWEIGHT: the logged weight is extra load only, so it may be zero (pull-ups, dips). */
export const loadTypeSchema = z.enum(['EXTERNAL', 'BODYWEIGHT']);
export type LoadType = z.infer<typeof loadTypeSchema>;

export const EXERCISE_NAME_MAX_LENGTH = 80;

const exerciseNameSchema = z
  .string()
  .trim()
  .min(1, { error: 'Enter a name' })
  .max(EXERCISE_NAME_MAX_LENGTH, { error: `Use at most ${EXERCISE_NAME_MAX_LENGTH} characters` })
  .regex(/^\P{Cc}*$/u, { error: 'Must not contain control characters' });

export const exerciseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  muscleGroup: muscleGroupSchema,
  loadType: loadTypeSchema,
  /** Custom exercises belong to the user; the others are the read-only global library. */
  isCustom: z.boolean(),
});
export type Exercise = z.infer<typeof exerciseSchema>;

export const createExerciseSchema = z.object({
  name: exerciseNameSchema,
  muscleGroup: muscleGroupSchema,
  loadType: loadTypeSchema,
});
export type CreateExerciseInput = z.infer<typeof createExerciseSchema>;

export const updateExerciseSchema = createExerciseSchema.partial();
export type UpdateExerciseInput = z.infer<typeof updateExerciseSchema>;

export const exerciseListQuerySchema = paginationQuerySchema.extend({
  search: z
    .string()
    .trim()
    .max(EXERCISE_NAME_MAX_LENGTH)
    .regex(/^\P{Cc}*$/u)
    .optional(),
  muscleGroup: muscleGroupSchema.optional(),
});
export type ExerciseListQuery = z.infer<typeof exerciseListQuerySchema>;
