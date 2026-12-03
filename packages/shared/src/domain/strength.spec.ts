import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { E1RM_MAX_REPS, estimateOneRepMax, trainingVolume } from './strength.js';

/** Plausible weights with the stored precision of two decimals. */
const weight = fc.integer({ min: 1, max: 100_000 }).map((hundredths) => hundredths / 100);

describe('estimateOneRepMax', () => {
  it.each([
    [100, 1, 100],
    [100, 2, 106.67],
    [100, 10, 133.33],
    [80, 12, 112],
    [62.5, 8, 79.17],
    [100, 13, null],
    [0, 5, null],
  ])('%s kg × %s → %s', (weightKg, reps, expected) => {
    expect(estimateOneRepMax(weightKg, reps)).toBe(expected);
  });

  it.each([
    [100, 0],
    [100, 2.5],
    [-1, 5],
    [Number.NaN, 5],
  ])('throws for %s kg × %s', (weightKg, reps) => {
    expect(() => estimateOneRepMax(weightKg, reps)).toThrow(RangeError);
  });

  it('is never below the weight lifted and never falls with more reps or more weight', () => {
    fc.assert(
      fc.property(weight, fc.integer({ min: 1, max: E1RM_MAX_REPS - 1 }), (kg, reps) => {
        const estimate = estimateOneRepMax(kg, reps) ?? 0;
        expect(estimate).toBeGreaterThanOrEqual(kg);
        expect(estimateOneRepMax(kg, reps + 1) ?? 0).toBeGreaterThanOrEqual(estimate);
        expect(estimateOneRepMax(kg + 1, reps) ?? 0).toBeGreaterThan(estimate);
      }),
    );
  });
});

describe('trainingVolume', () => {
  const set = (weightKg: number, reps: number, isWarmup = false) => ({ weightKg, reps, isWarmup });

  it('sums weight × reps and leaves warm-ups out', () => {
    expect(trainingVolume([set(40, 10, true), set(100, 5), set(102.5, 4)])).toBe(910);
    expect(trainingVolume([])).toBe(0);
  });

  it('has no floating point noise', () => {
    expect(trainingVolume([set(0.1, 3), set(0.2, 3)])).toBe(0.9);
  });

  it('does not depend on the order of the sets', () => {
    const sets = fc.array(fc.tuple(weight, fc.integer({ min: 1, max: 50 })), { maxLength: 30 });
    fc.assert(
      fc.property(sets, (pairs) => {
        const list = pairs.map(([kg, reps]) => set(kg, reps));
        expect(trainingVolume([...list].reverse())).toBe(trainingVolume(list));
      }),
    );
  });

  it('throws on invalid sets, even warm-ups', () => {
    expect(() => trainingVolume([set(50, 0, true)])).toThrow(RangeError);
  });
});
