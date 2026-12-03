import {
  FOOD_BRAND_MAX_LENGTH,
  FOOD_NAME_MAX_LENGTH,
  foodInputSchema,
  offCodeSchema,
} from '@gym/shared';
import type { FoodInput, OffProduct } from '@gym/shared';
import { z } from 'zod';

const KJ_PER_KCAL = 4.184;
/** Left over when a cut goes through the middle of an emoji. */
const HALF_CHARACTER_AT_END = /[\uD800-\uDBFF]$/;

// Anyone can edit Open Food Facts, so nothing here is trusted: every field may be missing, have another
// type, or be absurd. A bad field must not break the rest.
const optionalText = z.string().optional().catch(undefined);
const optionalNumber = z
  .union([z.number(), z.string().trim().min(1).pipe(z.coerce.number())])
  .optional()
  .catch(undefined);
const brandsSchema = z
  .union([z.string(), z.array(z.string()).transform((brands) => brands.join(', '))])
  .optional()
  .catch(undefined);

const hitSchema = z.object({
  code: offCodeSchema,
  product_name: optionalText,
  brands: brandsSchema,
});
export const offSearchResponseSchema = z.object({ hits: z.array(z.unknown()) });

export const offProductResponseSchema = z.object({
  product: z.object({
    product_name: optionalText,
    brands: brandsSchema,
    nutriments: z
      .object({
        'energy-kcal_100g': optionalNumber,
        'energy-kj_100g': optionalNumber,
        energy_100g: optionalNumber,
        proteins_100g: optionalNumber,
        carbohydrates_100g: optionalNumber,
        fat_100g: optionalNumber,
      })
      .catch({}),
  }),
});

export function toOffProducts(response: z.infer<typeof offSearchResponseSchema>): OffProduct[] {
  const products = new Map<string, OffProduct>();
  for (const hit of response.hits) {
    const { data } = hitSchema.safeParse(hit);
    const name = cleanText(data?.product_name, FOOD_NAME_MAX_LENGTH);
    if (!data || name === null) continue;
    products.set(data.code, { code: data.code, name, brand: cleanBrand(data.brands) });
  }
  return [...products.values()];
}

/** Null when the product has no usable name or calories. */
export function toFoodInput(response: z.infer<typeof offProductResponseSchema>): FoodInput | null {
  const { product } = response;
  const { nutriments } = product;
  const kj = nutriments['energy-kj_100g'] ?? nutriments.energy_100g;
  const kcal = nutriments['energy-kcal_100g'] ?? (kj === undefined ? undefined : kj / KJ_PER_KCAL);
  const { data } = foodInputSchema.safeParse({
    name: cleanText(product.product_name, FOOD_NAME_MAX_LENGTH),
    brand: cleanBrand(product.brands),
    per100g: {
      kcal: round(kcal),
      proteinG: round(nutriments.proteins_100g),
      carbsG: round(nutriments.carbohydrates_100g),
      fatG: round(nutriments.fat_100g),
    },
  });
  return data ?? null;
}

function round(value: number | undefined): number | null {
  return value === undefined ? null : Math.round(value * 100) / 100;
}

function cleanText(text: string | undefined, maxLength: number): string | null {
  const clean = (text ?? '').replace(/[\p{Cc}\s]+/gu, ' ').trim();
  return clean === '' ? null : clean.slice(0, maxLength).replace(HALF_CHARACTER_AT_END, '').trim();
}

/** The search service prefixes brands with a language: "xx:chobani". */
function cleanBrand(brands: string | undefined): string | null {
  return cleanText(brands?.replace(/(^|, )[a-z]{2}:/g, '$1'), FOOD_BRAND_MAX_LENGTH);
}
