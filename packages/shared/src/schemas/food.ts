import { z } from 'zod';

import { paginationQuerySchema } from './common.js';

export const FOOD_NAME_MAX_LENGTH = 150;
export const FOOD_BRAND_MAX_LENGTH = 100;
/** Pure fat has 900 kcal per 100 g; nothing has more. */
export const KCAL_PER_100G_MAX = 900;
const MACRO_PER_100G_MAX = 100;
/** A little above 100 g, because labels round each value. */
const MACRO_SUM_MAX = 105;

const textWithout = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Use at most ${max} characters` })
    .regex(/^\P{Cc}*$/u, { error: `${label} must not contain control characters` });

const foodNameSchema = textWithout('The name', FOOD_NAME_MAX_LENGTH).min(1, {
  error: 'Enter a name',
});
const foodBrandSchema = textWithout('The brand', FOOD_BRAND_MAX_LENGTH);

const kcalError = `Enter calories from 0 to ${KCAL_PER_100G_MAX}`;
const macroError = `Enter grams from 0 to ${MACRO_PER_100G_MAX}`;

const kcalPer100gSchema = z
  .number({ error: kcalError })
  .min(0, { error: kcalError })
  .max(KCAL_PER_100G_MAX, { error: kcalError });
const macroPer100gSchema = z
  .number({ error: macroError })
  .min(0, { error: macroError })
  .max(MACRO_PER_100G_MAX, { error: macroError });

const per100gFields = {
  kcal: kcalPer100gSchema,
  proteinG: macroPer100gSchema.nullable(),
  carbsG: macroPer100gSchema.nullable(),
  fatG: macroPer100gSchema.nullable(),
};
export const nutrientsSchema = z.object(per100gFields);

export const foodSourceSchema = z.enum(['CUSTOM', 'OPEN_FOOD_FACTS', 'USDA']);
export type FoodSource = z.infer<typeof foodSourceSchema>;

export const foodSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  brand: z.string().nullable(),
  source: foodSourceSchema,
  per100g: nutrientsSchema,
});
export type Food = z.infer<typeof foodSchema>;

/** Also used for products from Open Food Facts, which can be just as wrong as typed values. */
export const foodInputSchema = z.object({
  name: foodNameSchema,
  brand: foodBrandSchema
    .transform((brand) => (brand === '' ? null : brand))
    .nullable()
    .default(null),
  per100g: z
    .object(per100gFields)
    .refine(
      ({ proteinG, carbsG, fatG }) =>
        (proteinG ?? 0) + (carbsG ?? 0) + (fatG ?? 0) <= MACRO_SUM_MAX,
      {
        error: 'Protein, carbs and fat together cannot be more than 100 g per 100 g',
        path: ['proteinG'],
      },
    ),
});
export type FoodInput = z.infer<typeof foodInputSchema>;

const foodSearchTermSchema = z
  .string()
  .trim()
  .max(FOOD_NAME_MAX_LENGTH)
  .regex(/^\P{Cc}*$/u);

export const foodListQuerySchema = paginationQuerySchema.extend({
  search: foodSearchTermSchema.optional(),
});
export type FoodListQuery = z.infer<typeof foodListQuerySchema>;

const OFF_SEARCH_MIN_LENGTH = 2;

export const offSearchQuerySchema = z.object({
  search: foodSearchTermSchema.min(OFF_SEARCH_MIN_LENGTH),
});
export type OffSearchQuery = z.infer<typeof offSearchQuerySchema>;

/** A barcode; digits only, so it can safely become part of a URL. */
export const offCodeSchema = z.string().regex(/^\d{4,24}$/);

/** A search result. Nutrition values are only fetched once it is picked. */
export const offProductSchema = z.object({
  code: offCodeSchema,
  name: z.string(),
  brand: z.string().nullable(),
});
export type OffProduct = z.infer<typeof offProductSchema>;

export const importFoodSchema = z.object({ code: offCodeSchema });
export type ImportFoodInput = z.infer<typeof importFoodSchema>;

/** A food from the user's own diary, with the portion they used last. */
export const recentFoodSchema = z.object({ food: foodSchema, lastGrams: z.number() });
export type RecentFood = z.infer<typeof recentFoodSchema>;
