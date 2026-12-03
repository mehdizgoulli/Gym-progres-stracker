import type { Food } from '@gym/shared';

import type { Prisma } from '../../generated/prisma/client.js';

export const foodSelect = {
  id: true,
  name: true,
  brand: true,
  source: true,
  kcal: true,
  proteinG: true,
  carbsG: true,
  fatG: true,
} satisfies Prisma.FoodSelect;

export type FoodRow = Prisma.FoodGetPayload<{ select: typeof foodSelect }>;

export function toFood(row: FoodRow): Food {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    source: row.source,
    per100g: {
      kcal: row.kcal.toNumber(),
      proteinG: row.proteinG?.toNumber() ?? null,
      carbsG: row.carbsG?.toNumber() ?? null,
      fatG: row.fatG?.toNumber() ?? null,
    },
  };
}
