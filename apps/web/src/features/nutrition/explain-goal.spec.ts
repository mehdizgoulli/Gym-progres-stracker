import type { NutritionGoal } from '@gym/shared';
import { describe, expect, it } from 'vitest';

import { explainGoal } from './explain-goal';

const goal: NutritionGoal = {
  validFrom: '2026-12-03',
  calories: 2207,
  proteinG: 160,
  fatG: 61,
  carbsG: 255,
  bmrKcal: 1780,
  tdeeKcal: 2759,
  isRaisedToBmr: false,
  weightKg: 80,
  activityLevel: 'MODERATE',
  goal: 'CUT',
};
const explain = (changes: Partial<NutritionGoal> = {}) =>
  explainGoal({ ...goal, ...changes }, 'METRIC').join('\n');

describe('explainGoal', () => {
  it('walks from rest to activity to goal', () => {
    const text = explain();
    expect(text).toContain('about 1,780 kcal a day');
    expect(text).toContain('(80 kg)');
    expect(text).toContain('2,759 kcal (× 1.55)');
    expect(text).toContain('For “Lose weight” we take off 20%: 2,207 kcal.');
    expect(text).not.toContain('raised');
  });

  it('explains gaining and keeping weight', () => {
    expect(explain({ goal: 'BULK', calories: 3173 })).toContain('we add 15%: 3,173 kcal');
    expect(explain({ goal: 'MAINTAIN', calories: 2759 })).toContain('eat as much as you use');
  });

  it('says when and why the target was raised', () => {
    const text = explain({ tdeeKcal: 2136, calories: 1780, isRaisedToBmr: true });
    expect(text).toContain('we take off 20%: 1,709 kcal');
    expect(text).toContain('your target was raised to 1,780 kcal');
  });
});
