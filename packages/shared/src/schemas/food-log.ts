import { z } from 'zod';

import { logDateSchema } from './common.js';
import { foodSchema } from './food.js';

/** In the order of the day. */
export const mealTypeSchema = z.enum(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK']);
export type MealType = z.infer<typeof mealTypeSchema>;

export const PORTION_GRAMS_MAX = 5000;
export const MEAL_ITEMS_MAX = 50;
export const MEAL_TEMPLATE_NAME_MAX_LENGTH = 80;

const gramsError = `Enter grams from 0.1 to ${PORTION_GRAMS_MAX}`;
export const portionGramsSchema = z
  .number({ error: gramsError })
  .min(0.1, { error: gramsError })
  .max(PORTION_GRAMS_MAX, { error: gramsError })
  .multipleOf(0.1, { error: 'Use at most one decimal' });

const portionSchema = z.object({ foodId: z.uuid(), grams: portionGramsSchema });
export type Portion = z.infer<typeof portionSchema>;

export const foodLogQuerySchema = z.object({ date: logDateSchema });
export type FoodLogQuery = z.infer<typeof foodLogQuerySchema>;

export const createFoodLogSchema = z.object({
  date: logDateSchema,
  mealType: mealTypeSchema,
  items: z.array(portionSchema).min(1).max(MEAL_ITEMS_MAX),
});
export type CreateFoodLogInput = z.infer<typeof createFoodLogSchema>;

export const updateFoodLogSchema = z.object({ grams: portionGramsSchema });
export type UpdateFoodLogInput = z.infer<typeof updateFoodLogSchema>;

export const foodLogEntrySchema = z.object({
  id: z.uuid(),
  mealType: mealTypeSchema,
  grams: z.number(),
  food: foodSchema,
});
export type FoodLogEntry = z.infer<typeof foodLogEntrySchema>;

export const nutrientTotalsSchema = z.object({
  kcal: z.number(),
  proteinG: z.number(),
  carbsG: z.number(),
  fatG: z.number(),
  incomplete: z.array(z.enum(['proteinG', 'carbsG', 'fatG'])),
});

export const foodLogDaySchema = z.object({
  date: z.iso.date(),
  /** In the order they were logged. */
  entries: z.array(foodLogEntrySchema),
  totals: nutrientTotalsSchema,
});
export type FoodLogDay = z.infer<typeof foodLogDaySchema>;

export const createMealTemplateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'Enter a name' })
    .max(MEAL_TEMPLATE_NAME_MAX_LENGTH, {
      error: `Use at most ${MEAL_TEMPLATE_NAME_MAX_LENGTH} characters`,
    })
    .regex(/^\P{Cc}*$/u, { error: 'Must not contain control characters' }),
  items: z.array(portionSchema).min(1).max(MEAL_ITEMS_MAX),
});
export type CreateMealTemplateInput = z.infer<typeof createMealTemplateSchema>;

export const mealTemplateSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  items: z.array(z.object({ grams: z.number(), food: foodSchema })),
});
export type MealTemplate = z.infer<typeof mealTemplateSchema>;

/** Copies the meal into the diary; later changes to either do not affect the other. */
export const applyMealTemplateSchema = z.object({
  date: logDateSchema,
  mealType: mealTypeSchema,
});
export type ApplyMealTemplateInput = z.infer<typeof applyMealTemplateSchema>;
