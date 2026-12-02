import type { Exercise } from '@gym/shared';
import { describe, expect, it } from 'vitest';

import {
  emptySet,
  fieldsForNewSession,
  sessionFormSchema,
  toExerciseFields,
  toSessionInput,
} from './session-form';
import type { SetFields } from './session-form';

const bench: Exercise = {
  id: '01936f0e-8c2b-7a3e-9c4d-000000000001',
  name: 'Bench press',
  muscleGroup: 'CHEST',
  loadType: 'EXTERNAL',
  isCustom: false,
};
const pullUp: Exercise = {
  ...bench,
  id: '01936f0e-8c2b-7a3e-9c4d-000000000002',
  name: 'Pull-up',
  loadType: 'BODYWEIGHT',
};
const set = (weightKg: number | null, reps: number | null): SetFields => ({
  ...emptySet(),
  weightKg,
  reps,
});
const fields = (...exercises: [Exercise, SetFields[]][]) => ({
  ...fieldsForNewSession('2026-12-02'),
  exercises: exercises.map(([exercise, sets]) => ({ ...toExerciseFields(exercise), sets })),
});
const errorPaths = (value: unknown) =>
  sessionFormSchema.safeParse(value).error?.issues.map((issue) => issue.path.join('.')) ?? [];

describe('session form', () => {
  it('starts from a template with one empty row per target set', () => {
    const template = {
      id: 't',
      name: 'Push day',
      exercises: [{ exercise: bench, targetSets: 5, targetReps: 5 }],
    };
    const result = fieldsForNewSession('2026-12-02', template);
    expect(result.name).toBe('Push day');
    expect(result.exercises[0]).toMatchObject({ name: 'Bench press', targetReps: 5 });
    expect(result.exercises[0]?.sets).toHaveLength(5);
  });

  it('leaves out empty rows and skipped exercises', () => {
    const value = fields([bench, [set(60, 5), emptySet()]], [pullUp, [emptySet()]]);
    expect(errorPaths(value)).toEqual([]);
    expect(toSessionInput(value, null).exercises).toEqual([
      { exerciseId: bench.id, sets: [{ weightKg: 60, reps: 5, rpe: null, isWarmup: false }] },
    ]);
  });

  it('lets only bodyweight sets omit the weight', () => {
    const value = fields([pullUp, [set(null, 10)]]);
    expect(errorPaths(value)).toEqual([]);
    expect(toSessionInput(value, null).exercises[0]?.sets[0]?.weightKg).toBe(0);
    expect(errorPaths(fields([bench, [set(null, 10)]]))).toEqual(['exercises.0.sets.0.weightKg']);
  });

  it('points at the exact cell that is wrong', () => {
    const value = fields(
      [bench, [set(60, 5)]],
      [pullUp, [set(0, 5), set(Number.NaN, 5), set(10, null)]],
    );
    expect(errorPaths(value)).toEqual(['exercises.1.sets.1.weightKg', 'exercises.1.sets.2.reps']);
  });

  it('requires at least one set', () => {
    expect(errorPaths(fields([bench, [emptySet()]]))).toEqual(['exercises']);
  });
});
