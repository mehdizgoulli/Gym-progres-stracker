import { describe, expect, it } from 'vitest';

import { lastPerformanceQuerySchema, saveWorkoutSessionSchema } from './workout-session.js';

const exerciseId = '01936f0e-8c2b-7a3e-9c4d-000000000001';
const otherId = '01936f0e-8c2b-7a3e-9c4d-000000000002';
const withSet = (set: object) => ({
  date: '2026-12-02',
  name: 'Push day',
  exercises: [{ exerciseId, sets: [{ weightKg: 80, reps: 8, ...set }] }],
});
const accepts = (input: unknown) => saveWorkoutSessionSchema.safeParse(input).success;

describe('saveWorkoutSessionSchema', () => {
  it('fills in defaults and strips unknown keys', () => {
    expect(saveWorkoutSessionSchema.parse({ ...withSet({ userId: 'x' }), userId: 'x' })).toEqual({
      date: '2026-12-02',
      name: 'Push day',
      notes: '',
      templateId: null,
      exercises: [{ exerciseId, sets: [{ weightKg: 80, reps: 8, rpe: null, isWarmup: false }] }],
    });
  });

  it.each([
    [{ weightKg: 0 }, true],
    [{ weightKg: 1000 }, true],
    [{ weightKg: 61.23 }, true],
    [{ weightKg: 1000.01 }, false],
    [{ weightKg: -1 }, false],
    [{ weightKg: 61.234 }, false],
    [{ weightKg: Number.NaN }, false],
    [{ reps: 500 }, true],
    [{ reps: 501 }, false],
    [{ reps: 0 }, false],
    [{ reps: 8.5 }, false],
    [{ rpe: 8.5 }, true],
    [{ rpe: 8.3 }, false],
    [{ rpe: 11 }, false],
  ])('set %j valid: %s', (set, valid) => {
    expect(accepts(withSet(set))).toBe(valid);
  });

  it('accepts every weight with two decimals', () => {
    for (let hundredths = 0; hundredths <= 100_000; hundredths += 7) {
      expect(accepts(withSet({ weightKg: hundredths / 100 }))).toBe(true);
    }
  });

  it('rejects empty sessions, empty exercises and repeated exercises', () => {
    const base = withSet({});
    expect(accepts({ ...base, exercises: [] })).toBe(false);
    expect(accepts({ ...base, exercises: [{ exerciseId, sets: [] }] })).toBe(false);
    expect(accepts({ ...base, exercises: [...base.exercises, ...base.exercises] })).toBe(false);
  });

  it('keeps line breaks in notes but rejects NUL and impossible dates', () => {
    expect(accepts({ ...withSet({}), notes: 'line 1\nline 2' })).toBe(true);
    expect(accepts({ ...withSet({}), notes: 'a\u0000b' })).toBe(false);
    expect(accepts({ ...withSet({}), date: '2026-02-30' })).toBe(false);
    expect(accepts({ ...withSet({}), date: '1999-12-31' })).toBe(false);
  });
});

describe('lastPerformanceQuerySchema', () => {
  it('splits the id list and validates each id', () => {
    const query = { exerciseIds: `${exerciseId},${otherId}`, onOrBefore: '2026-12-02' };
    expect(lastPerformanceQuerySchema.parse(query).exerciseIds).toEqual([exerciseId, otherId]);
    expect(lastPerformanceQuerySchema.safeParse({ ...query, exerciseIds: 'a,b' }).success).toBe(
      false,
    );
  });
});
