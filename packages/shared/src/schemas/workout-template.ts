import { z } from 'zod';

import { exerciseSchema } from './exercise.js';

export const TEMPLATE_NAME_MAX_LENGTH = 80;
export const TEMPLATE_MAX_EXERCISES = 30;
export const TARGET_SETS_MAX = 20;
export const TARGET_REPS_MAX = 100;

const target = (max: number) => {
  const error = `Enter a whole number from 1 to ${max}`;
  return z.number({ error }).int({ error }).min(1, { error }).max(max, { error });
};

export const templateExerciseInputSchema = z.object({
  exerciseId: z.uuid(),
  targetSets: target(TARGET_SETS_MAX),
  targetReps: target(TARGET_REPS_MAX),
});
export type TemplateExerciseInput = z.infer<typeof templateExerciseInputSchema>;

const templateNameSchema = z
  .string()
  .trim()
  .min(1, { error: 'Enter a name' })
  .max(TEMPLATE_NAME_MAX_LENGTH, { error: `Use at most ${TEMPLATE_NAME_MAX_LENGTH} characters` })
  .regex(/^\P{Cc}*$/u, { error: 'Must not contain control characters' });

export const createWorkoutTemplateSchema = z.object({
  name: templateNameSchema,
  /** Array order is the workout order. */
  exercises: z
    .array(templateExerciseInputSchema)
    .min(1, { error: 'Add at least one exercise' })
    .max(TEMPLATE_MAX_EXERCISES, { error: `Use at most ${TEMPLATE_MAX_EXERCISES} exercises` })
    .refine((items) => new Set(items.map((item) => item.exerciseId)).size === items.length, {
      error: 'Each exercise can only be added once',
    }),
});
export type CreateWorkoutTemplateInput = z.infer<typeof createWorkoutTemplateSchema>;

/** `exercises`, when given, replaces the whole list. */
export const updateWorkoutTemplateSchema = createWorkoutTemplateSchema.partial();
export type UpdateWorkoutTemplateInput = z.infer<typeof updateWorkoutTemplateSchema>;

export const workoutTemplateSummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  exerciseCount: z.number().int(),
});
export type WorkoutTemplateSummary = z.infer<typeof workoutTemplateSummarySchema>;

export const workoutTemplateSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  exercises: z.array(
    z.object({
      exercise: exerciseSchema,
      targetSets: z.number().int(),
      targetReps: z.number().int(),
    }),
  ),
});
export type WorkoutTemplate = z.infer<typeof workoutTemplateSchema>;

/** The workout whose turn it is. Null without templates. */
export const nextWorkoutSchema = z.object({
  next: z
    .object({ template: workoutTemplateSchema, lastDoneOn: z.iso.date().nullable() })
    .nullable(),
});
export type NextWorkout = z.infer<typeof nextWorkoutSchema>;
