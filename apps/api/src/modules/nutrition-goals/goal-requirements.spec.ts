import { describe, expect, it } from 'vitest';

import { calculateGoal, missingRequirements } from './goal-requirements.js';
import type { GoalInputs } from './nutrition-goals.repository.js';

const today = '2026-12-03';
const complete: GoalInputs = {
  timezone: 'UTC',
  sex: 'MALE',
  birthDate: '1996-12-03',
  heightCm: 180,
  activityLevel: 'MODERATE',
  goal: 'CUT',
  weightKg: 80,
};

describe('nutrition goal requirements', () => {
  it('calculates for today once everything is known', () => {
    expect(missingRequirements(complete, today)).toEqual([]);
    expect(calculateGoal(complete, today)).toMatchObject({
      validFrom: today,
      calories: 2207,
      weightKg: 80,
      goal: 'CUT',
    });
  });

  it.each([
    [{ sex: null }, 'SEX'],
    [{ birthDate: null }, 'BIRTH_DATE'],
    [{ birthDate: '2008-12-04' }, 'ADULT_AGE'],
    [{ heightCm: null }, 'HEIGHT'],
    [{ activityLevel: null }, 'ACTIVITY_LEVEL'],
    [{ goal: null }, 'GOAL'],
    [{ weightKg: null }, 'BODY_WEIGHT'],
  ] as const)('%j → %s, and no goal', (change, requirement) => {
    const inputs = { ...complete, ...change };
    expect(missingRequirements(inputs, today)).toEqual([requirement]);
    expect(calculateGoal(inputs, today)).toBeNull();
  });

  it('accepts someone on their 18th birthday', () => {
    expect(missingRequirements({ ...complete, birthDate: '2008-12-03' }, today)).toEqual([]);
  });
});
