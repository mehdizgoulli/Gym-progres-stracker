import { z } from 'zod';

import { activityLevelSchema, nutritionGoalTypeSchema } from './user.js';

/** What is still needed before targets can be calculated. */
export const nutritionRequirementSchema = z.enum([
  'SEX',
  'BIRTH_DATE',
  'HEIGHT',
  'ACTIVITY_LEVEL',
  'GOAL',
  'BODY_WEIGHT',
  /** The birth date is known, but the formula does not apply below 18 years. */
  'ADULT_AGE',
]);
export type NutritionRequirement = z.infer<typeof nutritionRequirementSchema>;

const kcal = z.number().int().nonnegative();
const grams = z.number().int().nonnegative();

/** Targets with the numbers they came from, so that old ones can still be explained. */
export const nutritionGoalSchema = z.object({
  /** Applies from this day until the next goal starts. */
  validFrom: z.iso.date(),
  calories: kcal,
  proteinG: grams,
  fatG: grams,
  carbsG: grams,
  bmrKcal: kcal,
  tdeeKcal: kcal,
  isRaisedToBmr: z.boolean(),
  weightKg: z.number(),
  activityLevel: activityLevelSchema,
  goal: nutritionGoalTypeSchema,
});
export type NutritionGoal = z.infer<typeof nutritionGoalSchema>;

export const nutritionGoalQuerySchema = z.object({
  /** Today in the user's timezone when left out. */
  date: z.iso.date().optional(),
});
export type NutritionGoalQuery = z.infer<typeof nutritionGoalQuerySchema>;

export const nutritionGoalStatusSchema = z.object({
  /** The goal in force on the requested day. */
  goal: nutritionGoalSchema.nullable(),
  /** When not empty, the targets are no longer updated. */
  missing: z.array(nutritionRequirementSchema),
});
export type NutritionGoalStatus = z.infer<typeof nutritionGoalStatusSchema>;
