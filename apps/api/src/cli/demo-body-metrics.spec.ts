import { saveBodyMetricsSchema } from '@gym/shared';
import { describe, expect, it } from 'vitest';

import { generateDemoBodyMetrics } from './demo-body-metrics.js';

describe('generateDemoBodyMetrics', () => {
  it('gives valid days in order, none in the future', () => {
    const days = generateDemoBodyMetrics('2026-12-03', 26);
    expect(days.every((day) => saveBodyMetricsSchema.safeParse(day).success)).toBe(true);
    const dates = days.map((day) => day.date);
    expect(dates).toEqual([...new Set(dates)].sort());
    expect((dates.at(-1) ?? '') <= '2026-12-03').toBe(true);
    expect(days.filter((day) => day.metrics.length > 1).length).toBeGreaterThan(15);
  });
});
