import type { MacroName, MealType } from '@gym/shared';

export const MEAL_LABELS: Record<MealType, string> = {
  BREAKFAST: 'Breakfast',
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
  SNACK: 'Snacks',
};

export const MACRO_LABELS: Record<MacroName, string> = {
  proteinG: 'Protein',
  carbsG: 'Carbs',
  fatG: 'Fat',
};
