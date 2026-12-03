import type { ActivityLevel, NutritionGoalType, Sex } from '../schemas/user.js';

import { dateParts } from './dates.js';

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  VERY_ACTIVE: 1.725,
  EXTRA_ACTIVE: 1.9,
};

/** Share of the daily energy use that is added or removed. */
export const GOAL_ADJUSTMENTS: Record<NutritionGoalType, number> = {
  CUT: -0.2,
  MILD_CUT: -0.1,
  MAINTAIN: 0,
  LEAN_BULK: 0.1,
  BULK: 0.15,
};

export const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;

/** Mifflin–St Jeor was made for adults. */
export const NUTRITION_MIN_AGE = 18;

const PROTEIN_G_PER_KG = 1.8;
/** More protein protects muscle while losing weight. */
const PROTEIN_G_PER_KG_LOSING = 2;
const FAT_SHARE_OF_KCAL = 0.25;
const FAT_MIN_G_PER_KG = 0.6;

export interface BodyData {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
}

export interface NutritionInput extends BodyData {
  activityLevel: ActivityLevel;
  goal: NutritionGoalType;
}

export interface NutritionTargets {
  bmrKcal: number;
  tdeeKcal: number;
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  /** The goal asked for less than the body uses at rest, so the target was raised to that. */
  isRaisedToBmr: boolean;
}

/** Completed years on a given day. */
export function ageOn(birthDate: string, date: string): number {
  const birth = dateParts(birthDate);
  const day = dateParts(date);
  const hadBirthday =
    day.month > birth.month || (day.month === birth.month && day.day >= birth.day);
  return day.year - birth.year - (hadBirthday ? 0 : 1);
}

/** Energy used at rest per day (Mifflin–St Jeor), not rounded. */
export function basalMetabolicRate({ sex, age, heightCm, weightKg }: BodyData): number {
  if (!(weightKg > 0) || !(heightCm > 0)) throw new RangeError('Invalid body data');
  if (!Number.isInteger(age) || age < NUTRITION_MIN_AGE) throw new RangeError('Adults only');
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'MALE' ? 5 : -161);
}

export function calculateNutritionTargets(input: NutritionInput): NutritionTargets {
  const bmr = basalMetabolicRate(input);
  const tdee = bmr * ACTIVITY_FACTORS[input.activityLevel];
  const bmrKcal = Math.round(bmr);
  const wanted = Math.round(tdee * (1 + GOAL_ADJUSTMENTS[input.goal]));
  const calories = Math.max(wanted, bmrKcal);
  return {
    bmrKcal,
    tdeeKcal: Math.round(tdee),
    calories,
    isRaisedToBmr: wanted < bmrKcal,
    ...splitMacros(calories, input.weightKg, input.goal),
  };
}

/** Protein and fat come first; carbohydrates fill what is left. */
function splitMacros(calories: number, weightKg: number, goal: NutritionGoalType) {
  const isLosing = GOAL_ADJUSTMENTS[goal] < 0;
  const wantedProtein = weightKg * (isLosing ? PROTEIN_G_PER_KG_LOSING : PROTEIN_G_PER_KG);
  const minFat = weightKg * FAT_MIN_G_PER_KG;
  const usualFat = Math.max((calories * FAT_SHARE_OF_KCAL) / KCAL_PER_GRAM.fat, minFat);

  // Only very heavy bodies on few calories get here: give up fat down to its minimum, then protein.
  const fatRoom = (calories - wantedProtein * KCAL_PER_GRAM.protein) / KCAL_PER_GRAM.fat;
  const fatG = Math.round(Math.max(Math.min(usualFat, fatRoom), minFat));
  const proteinRoom = (calories - fatG * KCAL_PER_GRAM.fat) / KCAL_PER_GRAM.protein;
  const proteinG = Math.round(Math.min(wantedProtein, proteinRoom));
  const left = calories - fatG * KCAL_PER_GRAM.fat - proteinG * KCAL_PER_GRAM.protein;
  return { proteinG, fatG, carbsG: Math.max(0, Math.round(left / KCAL_PER_GRAM.carbs)) };
}
