import type { ActivityLevel, NutritionGoalType } from '@gym/shared';

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  SEDENTARY: 'Sitting most of the day, little exercise',
  LIGHT: 'Light exercise 1 to 3 days a week',
  MODERATE: 'Exercise 3 to 5 days a week',
  VERY_ACTIVE: 'Hard exercise 6 to 7 days a week',
  EXTRA_ACTIVE: 'Physical job and hard exercise',
};

export const GOAL_LABELS: Record<NutritionGoalType, string> = {
  CUT: 'Lose weight',
  MILD_CUT: 'Lose weight slowly',
  MAINTAIN: 'Keep my weight',
  LEAN_BULK: 'Gain weight slowly',
  BULK: 'Gain weight',
};
