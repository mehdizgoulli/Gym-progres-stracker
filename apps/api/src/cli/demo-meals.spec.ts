import { foodInputSchema, portionGramsSchema } from '@gym/shared';
import { describe, expect, it } from 'vitest';

import { generateDemoMeals } from './demo-meals.js';

describe('generateDemoMeals', () => {
  it('only contains foods and portions the API would accept', () => {
    const meals = generateDemoMeals('2026-12-03');
    for (const { grams, ...food } of meals.flatMap((meal) => meal.foods)) {
      expect(foodInputSchema.parse(food)).toEqual(food);
      expect(portionGramsSchema.safeParse(grams).success).toBe(true);
    }
    expect(meals[0]?.date).toBe('2026-11-27');
    expect(meals.at(-1)).toMatchObject({ date: '2026-12-03', mealType: 'LUNCH' });
  });
});
