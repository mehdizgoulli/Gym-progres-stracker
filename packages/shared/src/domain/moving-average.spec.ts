import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { addDays } from './dates.js';
import { trailingAverage } from './moving-average.js';

const point = (date: string, value: number) => ({ date, value });

describe('trailingAverage', () => {
  it('averages the last seven calendar days, the current one included', () => {
    const daily = [80, 81, 79, 80, 82, 78, 80, 87].map((value, day) =>
      point(addDays('2026-11-01', day), value),
    );
    // Day 8 no longer includes day 1: (81+79+80+82+78+80+87) / 7
    expect(trailingAverage(daily)).toEqual([80, 80.5, 80, 80, 80.4, 80, 80, 81]);
  });

  it('skips days without a value instead of counting them as zero', () => {
    const points = [point('2026-11-01', 80), point('2026-11-04', 83), point('2026-11-07', 86)];
    expect(trailingAverage(points)).toEqual([80, 81.5, 83]);
  });

  it('forgets values that are a week old', () => {
    const weekly = [point('2026-11-01', 80), point('2026-11-08', 79), point('2026-11-15', 78)];
    expect(trailingAverage(weekly)).toEqual([80, 79, 78]);
    expect(trailingAverage([])).toEqual([]);
  });

  it('always stays between the lowest and highest value', () => {
    const values = fc.array(fc.integer({ min: 2500, max: 35_000 }), {
      minLength: 1,
      maxLength: 40,
    });
    fc.assert(
      fc.property(values, (hundredths) => {
        const points = hundredths.map((h, day) => point(addDays('2026-01-01', day * 2), h / 100));
        for (const average of trailingAverage(points)) {
          expect(average).toBeGreaterThanOrEqual(Math.min(...hundredths) / 100);
          expect(average).toBeLessThanOrEqual(Math.max(...hundredths) / 100);
        }
      }),
    );
  });
});
