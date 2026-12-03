import { addDays } from '@gym/shared';
import type { FoodInput, MealType } from '@gym/shared';

const DAYS = 7;

const food = (
  name: string,
  kcal: number,
  proteinG: number,
  carbsG: number,
  fatG: number,
): FoodInput => ({ name, brand: null, per100g: { kcal, proteinG, carbsG, fatG } });

// Rounded, typical values; only meant to make the demo account look alive.
const OATS = food('Rolled oats', 372, 13.5, 59, 7);
const MILK = food('Milk, 1.5% fat', 47, 3.4, 4.9, 1.5);
const BANANA = food('Banana', 89, 1.1, 20, 0.3);
const CHICKEN = food('Chicken breast, cooked', 165, 31, 0, 3.6);
const RICE = food('Rice, cooked', 130, 2.7, 28, 0.3);
const VEGETABLES = food('Mixed vegetables', 45, 2.5, 6, 0.5);
const OLIVE_OIL = food('Olive oil', 884, 0, 0, 100);
const EGGS = food('Eggs', 143, 12.6, 0.7, 9.5);
const BREAD = food('Wholegrain bread', 250, 9, 43, 3.5);
const YOGURT = food('Greek yogurt', 97, 9, 3.6, 5);

type Portion = [FoodInput, number];
const MEALS: { mealType: MealType; portions: Portion[] }[] = [
  {
    mealType: 'BREAKFAST',
    portions: [
      [OATS, 90],
      [MILK, 300],
      [BANANA, 120],
    ],
  },
  {
    mealType: 'LUNCH',
    portions: [
      [CHICKEN, 180],
      [RICE, 280],
      [VEGETABLES, 200],
      [OLIVE_OIL, 12],
    ],
  },
  {
    mealType: 'DINNER',
    portions: [
      [EGGS, 180],
      [BREAD, 140],
      [VEGETABLES, 150],
      [OLIVE_OIL, 8],
    ],
  },
  {
    mealType: 'SNACK',
    portions: [
      [YOGURT, 200],
      [BANANA, 110],
    ],
  },
];

export interface DemoMeal {
  date: string;
  mealType: MealType;
  foods: (FoodInput & { grams: number })[];
}

/** A week of similar days. Today has no dinner or snack yet. */
export function generateDemoMeals(today: string): DemoMeal[] {
  return Array.from({ length: DAYS }, (_, index) => DAYS - 1 - index).flatMap((daysAgo) =>
    MEALS.filter(
      ({ mealType }) => daysAgo > 0 || mealType === 'BREAKFAST' || mealType === 'LUNCH',
    ).map(({ mealType, portions }) => ({
      date: addDays(today, -daysAgo),
      mealType,
      foods: portions.map(([item, grams]) => ({ ...item, grams: grams + (daysAgo % 3) * 5 })),
    })),
  );
}
