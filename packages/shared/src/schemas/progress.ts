import { z } from 'zod';

import { daysBetween } from '../domain/dates.js';

import { exerciseSchema, muscleGroupSchema } from './exercise.js';
import { SESSION_MAX_EXERCISES, personalRecordSchema } from './workout-session.js';

/** Two years, leap day included. Keeps one request from aggregating a whole lifetime. */
export const PROGRESS_MAX_RANGE_DAYS = 731;

export const dateRangeFields = { from: z.iso.date(), to: z.iso.date() };
export const isValidRange = ({ from, to }: { from: string; to: string }): boolean =>
  from <= to && daysBetween(from, to) <= PROGRESS_MAX_RANGE_DAYS;
export const rangeError = {
  error: `The range must be in order and span at most ${PROGRESS_MAX_RANGE_DAYS} days`,
  path: ['to'],
};

export const progressRangeSchema = z.object(dateRangeFields).refine(isValidRange, rangeError);
export type ProgressRange = z.infer<typeof progressRangeSchema>;

export const strengthTrendQuerySchema = z
  .object({ ...dateRangeFields, exerciseId: z.uuid() })
  .refine(isValidRange, rangeError);
export type StrengthTrendQuery = z.infer<typeof strengthTrendQuerySchema>;

/** The best estimated 1RM of each training day that has one. */
export const strengthTrendSchema = z.array(
  z.object({ date: z.iso.date(), e1rmKg: z.number().positive() }),
);
export type StrengthTrend = z.infer<typeof strengthTrendSchema>;

/** Every week that overlaps the range, including those without training. Weeks are never cut. */
export const weeklyVolumeSchema = z.array(
  z.object({
    /** A Monday. */
    weekStart: z.iso.date(),
    totalKg: z.number(),
    byMuscleGroup: z.partialRecord(muscleGroupSchema, z.number()),
  }),
);
export type WeeklyVolume = z.infer<typeof weeklyVolumeSchema>;

/** Exercises that have a strength trend, most trained first. */
export const trainedExercisesSchema = z.array(exerciseSchema);

export const recordTimelineItemSchema = personalRecordSchema.omit({ setId: true }).extend({
  id: z.uuid(),
  date: z.iso.date(),
  sessionId: z.uuid(),
  exerciseName: z.string(),
});
export type RecordTimelineItem = z.infer<typeof recordTimelineItemSchema>;

export const exerciseBestsQuerySchema = z.object({
  /** Comma-separated in the URL. */
  exerciseIds: z
    .string()
    .transform((value) => value.split(','))
    .pipe(z.array(z.uuid()).min(1).max(SESSION_MAX_EXERCISES)),
});
export type ExerciseBestsQuery = z.infer<typeof exerciseBestsQuerySchema>;

/** Only exercises with a logged working set are listed. */
export const exerciseBestsListSchema = z.array(
  z.object({
    exerciseId: z.uuid(),
    e1rmKg: z.number().nullable(),
    weightByReps: z.record(z.string(), z.number()),
  }),
);
export type ExerciseBestsList = z.infer<typeof exerciseBestsListSchema>;
