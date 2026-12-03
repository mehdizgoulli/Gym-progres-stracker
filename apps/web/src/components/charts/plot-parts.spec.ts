import { describe, expect, it } from 'vitest';

import { axisNumberFormatter, niceTicks } from './plot-parts';

describe('niceTicks', () => {
  it.each([
    [
      [77.4, 80.9],
      [77, 78, 79, 80, 81],
    ],
    [
      [84.5, 87.5],
      [84, 85, 86, 87, 88],
    ],
    [
      [67.5, 112.5],
      [60, 80, 100, 120],
    ],
    [
      [80.2, 80.6],
      [80, 80.25, 80.5, 80.75],
    ],
    [[100], [100, 100.25]],
  ])('%j → %j', (values, ticks) => {
    expect(niceTicks(values)).toEqual(ticks);
  });

  it('always encloses the data with evenly spaced ticks', () => {
    for (const [min, max] of [
      [10, 250],
      [33.9, 35.6],
      [0.5, 400],
      [99.9, 100.1],
    ] as const) {
      const ticks = niceTicks([min, max]);
      expect(ticks[0]).toBeLessThanOrEqual(min);
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max);
      const steps = ticks.slice(1).map((tick, index) => tick - (ticks[index] ?? 0));
      expect(Math.max(...steps) - Math.min(...steps)).toBeLessThan(0.001);
    }
  });
});

describe('axisNumberFormatter', () => {
  it('uses one style for the whole axis', () => {
    expect([5000, 10_000].map(axisNumberFormatter([500, 12_000]))).toEqual(['5K', '10K']);
    expect(axisNumberFormatter([9000])(5000)).toBe('5,000');
  });
});
