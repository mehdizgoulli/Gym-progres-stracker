import { describe, expect, it } from 'vitest';

import { bodyMetricTypeSchema, saveBodyMetricsSchema } from './body-metric.js';

const accepts = (...metrics: unknown[]) =>
  saveBodyMetricsSchema.safeParse({ date: '2026-12-03', metrics }).success;

describe('saveBodyMetricsSchema', () => {
  it.each([
    ['BODY_WEIGHT', 25, true],
    ['BODY_WEIGHT', 350, true],
    ['BODY_WEIGHT', 80.25, true],
    ['BODY_WEIGHT', 24.99, false],
    ['BODY_WEIGHT', 350.01, false],
    ['BODY_WEIGHT', 80.255, false],
    ['BODY_WEIGHT', -80, false],
    ['BODY_WEIGHT', Number.NaN, false],
    ['WAIST', 10, true],
    ['WAIST', 250, true],
    ['WAIST', 82.5, true],
    ['WAIST', 9.9, false],
    ['WAIST', 250.1, false],
    ['WAIST', 82.55, false],
    ['HEAD', 55, false],
  ])('%s %s valid: %s', (type, value, valid) => {
    expect(accepts({ type, value })).toBe(valid);
  });

  it('takes every type at once, but none twice and not nothing', () => {
    expect(accepts(...bodyMetricTypeSchema.options.map((type) => ({ type, value: 80 })))).toBe(
      true,
    );
    expect(accepts({ type: 'WAIST', value: 80 }, { type: 'WAIST', value: 81 })).toBe(false);
    expect(accepts()).toBe(false);
  });

  it('strips unknown keys', () => {
    const metrics = [{ type: 'WAIST', value: 80, userId: 'x' }];
    expect(saveBodyMetricsSchema.parse({ date: '2026-12-03', metrics, userId: 'x' })).toEqual({
      date: '2026-12-03',
      metrics: [{ type: 'WAIST', value: 80 }],
    });
  });
});
