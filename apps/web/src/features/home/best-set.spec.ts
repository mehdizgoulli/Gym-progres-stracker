import type { LoggedSet } from '@gym/shared';
import { describe, expect, it } from 'vitest';

import { bestSet } from './best-set';

const set = (weightKg: number, reps: number, isWarmup = false): LoggedSet => ({
  id: `${weightKg}x${reps}`,
  weightKg,
  reps,
  rpe: null,
  isWarmup,
});

describe('bestSet', () => {
  it('prefers the stronger set over the heavier one, and ignores warm-ups', () => {
    expect(bestSet([set(120, 5, true), set(80, 5), set(77.5, 8)])?.id).toBe('77.5x8');
  });

  it('counts reps without weights', () => {
    expect(bestSet([set(0, 8), set(0, 12), set(0, 10)])?.reps).toBe(12);
  });

  it('needs a working set', () => {
    expect(bestSet([set(40, 10, true)])).toBeUndefined();
  });
});
