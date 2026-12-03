import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { activityLevelSchema, nutritionGoalTypeSchema, sexSchema } from '../schemas/user.js';

import {
  KCAL_PER_GRAM,
  ageOn,
  basalMetabolicRate,
  calculateNutritionTargets,
} from './nutrition.js';
import type { NutritionInput } from './nutrition.js';

const man: NutritionInput = {
  sex: 'MALE',
  age: 30,
  heightCm: 180,
  weightKg: 80,
  activityLevel: 'MODERATE',
  goal: 'MAINTAIN',
};
const woman: NutritionInput = {
  sex: 'FEMALE',
  age: 25,
  heightCm: 165,
  weightKg: 60,
  activityLevel: 'LIGHT',
  goal: 'MAINTAIN',
};

describe('ageOn', () => {
  it.each([
    ['1996-12-03', '2026-12-02', 29],
    ['1996-12-03', '2026-12-03', 30],
    ['2000-02-29', '2026-02-28', 25],
    ['2000-02-29', '2026-03-01', 26],
    ['2026-12-03', '2026-12-03', 0],
  ])('born %s, on %s → %i', (birthDate, date, age) => {
    expect(ageOn(birthDate, date)).toBe(age);
  });
});

describe('basalMetabolicRate', () => {
  it('matches hand-computed values', () => {
    expect(basalMetabolicRate(man)).toBe(1780); // 800 + 1125 - 150 + 5
    expect(basalMetabolicRate(woman)).toBe(1345.25); // 600 + 1031.25 - 125 - 161
  });

  it.each([{ age: 17 }, { age: 30.5 }, { weightKg: 0 }, { heightCm: Number.NaN }])(
    'throws for %j',
    (change) => {
      expect(() => basalMetabolicRate({ ...man, ...change })).toThrow(RangeError);
    },
  );
});

describe('calculateNutritionTargets', () => {
  // Man: BMR 1780, × 1.55 = 2759. Woman: BMR 1345.25, × 1.375 = 1849.72.
  it.each([
    [man, { calories: 2759, proteinG: 144, fatG: 77, carbsG: 373 }],
    [
      { ...man, goal: 'CUT' },
      { calories: 2207, proteinG: 160, fatG: 61, carbsG: 255 },
    ],
    [
      { ...man, goal: 'MILD_CUT' },
      { calories: 2483, proteinG: 160, fatG: 69, carbsG: 306 },
    ],
    [
      { ...man, goal: 'LEAN_BULK' },
      { calories: 3035, proteinG: 144, fatG: 84, carbsG: 426 },
    ],
    [
      { ...man, goal: 'BULK' },
      { calories: 3173, proteinG: 144, fatG: 88, carbsG: 451 },
    ],
    [woman, { calories: 1850, proteinG: 108, fatG: 51, carbsG: 240 }],
  ] as [NutritionInput, object][])('%j → %j', (input, expected) => {
    expect(calculateNutritionTargets(input)).toMatchObject({ ...expected, isRaisedToBmr: false });
  });

  it.each([
    ['SEDENTARY', 2136],
    ['LIGHT', 2448],
    ['MODERATE', 2759],
    ['VERY_ACTIVE', 3071],
    ['EXTRA_ACTIVE', 3382],
  ] as const)('%s: %i kcal used per day', (activityLevel, tdeeKcal) => {
    expect(calculateNutritionTargets({ ...man, activityLevel }).tdeeKcal).toBe(tdeeKcal);
  });

  it('never goes below the energy used at rest, and says so', () => {
    const input = { ...man, activityLevel: 'SEDENTARY', goal: 'CUT' } as const;
    // 2136 × 0.8 = 1709, below the BMR of 1780.
    expect(calculateNutritionTargets(input)).toMatchObject({ calories: 1780, isRaisedToBmr: true });
    const mild = { ...input, goal: 'MILD_CUT' } as const;
    expect(calculateNutritionTargets(mild)).toMatchObject({ calories: 1922, isRaisedToBmr: false });
  });

  it('is safe and adds up for every allowed body', () => {
    const anyBody = fc.record({
      sex: fc.constantFrom(...sexSchema.options),
      age: fc.integer({ min: 18, max: 100 }),
      heightCm: fc.integer({ min: 100, max: 250 }),
      weightKg: fc.integer({ min: 250, max: 3500 }).map((tenths) => tenths / 10),
      activityLevel: fc.constantFrom(...activityLevelSchema.options),
      goal: fc.constantFrom(...nutritionGoalTypeSchema.options),
    });
    fc.assert(
      fc.property(anyBody, (input) => {
        const targets = calculateNutritionTargets(input);
        const { proteinG, fatG, carbsG } = targets;
        const sum =
          proteinG * KCAL_PER_GRAM.protein +
          fatG * KCAL_PER_GRAM.fat +
          carbsG * KCAL_PER_GRAM.carbs;
        expect(Math.abs(sum - targets.calories)).toBeLessThanOrEqual(2);
        expect(targets.calories).toBeGreaterThanOrEqual(targets.bmrKcal);
        expect(Math.min(proteinG, carbsG)).toBeGreaterThanOrEqual(0);
        expect(fatG).toBeGreaterThanOrEqual(Math.floor(input.weightKg * 0.6));
      }),
      { numRuns: 2000 },
    );
  });
});
