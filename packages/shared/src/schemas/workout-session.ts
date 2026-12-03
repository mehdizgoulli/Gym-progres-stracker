import { z } from 'zod';

import { exerciseSchema } from './exercise.js';

export const SESSION_NAME_MAX_LENGTH = 80;
export const SESSION_NOTES_MAX_LENGTH = 2000;
export const SESSION_MAX_EXERCISES = 30;
export const SETS_PER_EXERCISE_MAX = 30;
export const WEIGHT_KG_MAX = 1000;
export const LOGGED_REPS_MAX = 500;
const EARLIEST_SESSION_DATE = '2000-01-01';

const weightError = `Enter a weight from 0 to ${WEIGHT_KG_MAX} kg`;
const repsError = `Enter whole reps from 1 to ${LOGGED_REPS_MAX}`;
const rpeError = 'Enter an RPE from 1 to 10, in steps of 0.5';

export const setInputSchema = z.object({
  weightKg: z
    .number({ error: weightError })
    .min(0, { error: weightError })
    .max(WEIGHT_KG_MAX, { error: weightError })
    .multipleOf(0.01, { error: 'Use at most two decimals' }),
  reps: z
    .number({ error: repsError })
    .int({ error: repsError })
    .min(1, { error: repsError })
    .max(LOGGED_REPS_MAX, { error: repsError }),
  rpe: z
    .number({ error: rpeError })
    .min(1, { error: rpeError })
    .max(10, { error: rpeError })
    .multipleOf(0.5, { error: rpeError })
    .nullable()
    .default(null),
  isWarmup: z.boolean().default(false),
});
export type SetInput = z.infer<typeof setInputSchema>;

/** The API additionally rejects dates that are in the future in the user's timezone. */
export const sessionDateSchema = z.iso
  .date({ error: 'Enter a date' })
  .refine((date) => date >= EARLIEST_SESSION_DATE, { error: 'This date is too far in the past' });

export const sessionNameSchema = z
  .string()
  .trim()
  .min(1, { error: 'Enter a name' })
  .max(SESSION_NAME_MAX_LENGTH, { error: `Use at most ${SESSION_NAME_MAX_LENGTH} characters` })
  .regex(/^\P{Cc}*$/u, { error: 'Must not contain control characters' });

export const sessionNotesSchema = z
  .string()
  .trim()
  .max(SESSION_NOTES_MAX_LENGTH, { error: `Use at most ${SESSION_NOTES_MAX_LENGTH} characters` })
  // PostgreSQL cannot store NUL; line breaks and tabs are fine in notes.
  .refine((notes) => !notes.includes('\u0000'), { error: 'Contains an invalid character' });

export const saveWorkoutSessionSchema = z.object({
  date: sessionDateSchema,
  name: sessionNameSchema,
  notes: sessionNotesSchema.default(''),
  /** Where the session was started from. Its exercises are copied, not linked. */
  templateId: z.uuid().nullable().default(null),
  /** Array order is the order performed, for exercises and for sets. */
  exercises: z
    .array(
      z.object({
        exerciseId: z.uuid(),
        sets: z.array(setInputSchema).min(1).max(SETS_PER_EXERCISE_MAX),
      }),
    )
    .min(1, { error: 'Log at least one set' })
    .max(SESSION_MAX_EXERCISES, { error: `Use at most ${SESSION_MAX_EXERCISES} exercises` })
    .refine((items) => new Set(items.map((item) => item.exerciseId)).size === items.length, {
      error: 'Each exercise can only be added once',
    }),
});
export type SaveWorkoutSessionInput = z.infer<typeof saveWorkoutSessionSchema>;

const loggedSetSchema = z.object({
  id: z.uuid(),
  weightKg: z.number(),
  reps: z.number().int(),
  rpe: z.number().nullable(),
  isWarmup: z.boolean(),
});
export type LoggedSet = z.infer<typeof loggedSetSchema>;

export const recordTypeSchema = z.enum(['MAX_WEIGHT_AT_REPS', 'BEST_E1RM', 'BEST_SESSION_VOLUME']);

/** A record that beat an earlier value; first-time baselines are not reported. */
export const personalRecordSchema = z.object({
  type: recordTypeSchema,
  setId: z.uuid().nullable(),
  reps: z.number().int().nullable(),
  value: z.number(),
  previousValue: z.number(),
});
export type PersonalRecord = z.infer<typeof personalRecordSchema>;

export const workoutSessionSchema = z.object({
  id: z.uuid(),
  date: z.iso.date(),
  name: z.string(),
  notes: z.string(),
  templateId: z.uuid().nullable(),
  volumeKg: z.number(),
  exercises: z.array(
    z.object({
      exercise: exerciseSchema,
      sets: z.array(loggedSetSchema),
      records: z.array(personalRecordSchema),
    }),
  ),
});
export type WorkoutSession = z.infer<typeof workoutSessionSchema>;

export const workoutSessionSummarySchema = z.object({
  id: z.uuid(),
  date: z.iso.date(),
  name: z.string(),
  exerciseCount: z.number().int(),
  setCount: z.number().int(),
  volumeKg: z.number(),
  recordCount: z.number().int(),
});
export type WorkoutSessionSummary = z.infer<typeof workoutSessionSummarySchema>;

export const lastPerformanceQuerySchema = z.object({
  /** Comma-separated in the URL. */
  exerciseIds: z
    .string()
    .transform((value) => value.split(','))
    .pipe(z.array(z.uuid()).min(1).max(SESSION_MAX_EXERCISES)),
  /** Only sessions on or before this date count, so back-filling compares with the right one. */
  onOrBefore: z.iso.date(),
  /** The session being edited, which must not be compared with itself. */
  excludeSessionId: z.uuid().optional(),
});
export type LastPerformanceQuery = z.infer<typeof lastPerformanceQuerySchema>;

export const lastPerformanceSchema = z.object({
  exerciseId: z.uuid(),
  date: z.iso.date(),
  sets: z.array(loggedSetSchema),
});
export type LastPerformance = z.infer<typeof lastPerformanceSchema>;
