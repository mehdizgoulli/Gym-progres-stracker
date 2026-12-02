import { describe, expect, it } from 'vitest';

import {
  TARGET_REPS_MAX,
  TARGET_SETS_MAX,
  TEMPLATE_MAX_EXERCISES,
  createWorkoutTemplateSchema,
} from './workout-template.js';

const exerciseId = (n: number) => `01936f0e-8c2b-7a3e-9c4d-${String(n).padStart(12, '0')}`;
const item = (n: number, overrides = {}) => ({
  exerciseId: exerciseId(n),
  targetSets: 3,
  targetReps: 8,
  ...overrides,
});
const accepts = (exercises: unknown[]) =>
  createWorkoutTemplateSchema.safeParse({ name: 'Push day', exercises }).success;

describe('createWorkoutTemplateSchema', () => {
  it('keeps the exercise order', () => {
    const parsed = createWorkoutTemplateSchema.parse({
      name: ' Push ',
      exercises: [item(2), item(1)],
    });
    expect(parsed.name).toBe('Push');
    expect(parsed.exercises.map((e) => e.exerciseId)).toEqual([exerciseId(2), exerciseId(1)]);
  });

  it('requires between 1 and the maximum number of distinct exercises', () => {
    const many = Array.from({ length: TEMPLATE_MAX_EXERCISES + 1 }, (_, n) => item(n));
    expect(accepts([])).toBe(false);
    expect(accepts(many.slice(1))).toBe(true);
    expect(accepts(many)).toBe(false);
    expect(accepts([item(1), item(1)])).toBe(false);
  });

  it.each([
    [{ targetSets: 1, targetReps: 1 }, true],
    [{ targetSets: TARGET_SETS_MAX, targetReps: TARGET_REPS_MAX }, true],
    [{ targetSets: 0 }, false],
    [{ targetSets: TARGET_SETS_MAX + 1 }, false],
    [{ targetReps: TARGET_REPS_MAX + 1 }, false],
    [{ targetReps: 2.5 }, false],
    [{ targetReps: Number.NaN }, false],
  ])('targets %j valid: %s', (targets, valid) => {
    expect(accepts([item(1, targets)])).toBe(valid);
  });
});
