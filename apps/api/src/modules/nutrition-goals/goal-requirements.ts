import { NUTRITION_MIN_AGE, ageOn, calculateNutritionTargets } from '@gym/shared';
import type { NutritionRequirement } from '@gym/shared';

import type { GoalInputs, NewGoal } from './nutrition-goals.repository.js';

export function missingRequirements(inputs: GoalInputs, today: string): NutritionRequirement[] {
  const missing: NutritionRequirement[] = [];
  if (inputs.sex === null) missing.push('SEX');
  if (inputs.birthDate === null) missing.push('BIRTH_DATE');
  else if (ageOn(inputs.birthDate, today) < NUTRITION_MIN_AGE) missing.push('ADULT_AGE');
  if (inputs.heightCm === null) missing.push('HEIGHT');
  if (inputs.activityLevel === null) missing.push('ACTIVITY_LEVEL');
  if (inputs.goal === null) missing.push('GOAL');
  if (inputs.weightKg === null) missing.push('BODY_WEIGHT');
  return missing;
}

/** Null when anything is missing. */
export function calculateGoal(inputs: GoalInputs, today: string): NewGoal | null {
  const { sex, birthDate, heightCm, activityLevel, goal, weightKg } = inputs;
  if (missingRequirements(inputs, today).length > 0) return null;
  // Repeated for the type checker only; missingRequirements() has already ruled these out.
  if (!sex || !birthDate || !heightCm || !activityLevel || !goal || !weightKg) return null;

  const age = ageOn(birthDate, today);
  return {
    validFrom: today,
    weightKg,
    activityLevel,
    goal,
    ...calculateNutritionTargets({ sex, age, heightCm, weightKg, activityLevel, goal }),
  };
}
