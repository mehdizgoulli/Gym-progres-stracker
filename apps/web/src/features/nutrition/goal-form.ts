import {
  activityLevelSchema,
  birthDateSchema,
  bodyMetricValueSchema,
  heightCmSchema,
  nutritionGoalTypeSchema,
  sexSchema,
} from '@gym/shared';
import type { UserProfile } from '@gym/shared';
import { z } from 'zod';

/** Starts empty (null) but must be filled in to submit. */
function required<T extends z.ZodType>(schema: T, error: string) {
  return schema.nullable().refine((value) => value !== null, { error });
}

export function goalFormSchema(needsWeight: boolean) {
  const weight = bodyMetricValueSchema('BODY_WEIGHT');
  return z.object({
    sex: required(sexSchema, 'Choose one'),
    birthDate: required(birthDateSchema, 'Enter your birth date'),
    heightCm: required(heightCmSchema, 'Enter your height'),
    activityLevel: required(activityLevelSchema, 'Choose what fits you best'),
    goal: required(nutritionGoalTypeSchema, 'Choose a goal'),
    weightKg: needsWeight ? required(weight, 'Enter your weight') : weight.nullable(),
  });
}
export type GoalFields = z.input<ReturnType<typeof goalFormSchema>>;

export function goalFieldsFrom(user: UserProfile): GoalFields {
  return {
    sex: user.sex,
    birthDate: user.birthDate,
    heightCm: user.heightCm,
    activityLevel: user.activityLevel,
    goal: user.goal,
    weightKg: null,
  };
}
