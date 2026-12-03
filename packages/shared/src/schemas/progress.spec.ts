import { describe, expect, it } from 'vitest';

import {
  PROGRESS_MAX_RANGE_DAYS,
  progressRangeSchema,
  strengthTrendQuerySchema,
} from './progress.js';

describe('progress ranges', () => {
  it.each([
    ['2026-01-01', '2026-01-01', true],
    ['2024-12-03', '2026-12-03', true],
    ['2024-12-02', '2026-12-04', false],
    ['2026-01-02', '2026-01-01', false],
    ['2026-02-30', '2026-03-01', false],
  ])('%s to %s valid: %s', (from, to, valid) => {
    expect(progressRangeSchema.safeParse({ from, to }).success).toBe(valid);
    const exerciseId = '01936f0e-8c2b-7a3e-9c4d-000000000001';
    expect(strengthTrendQuerySchema.safeParse({ from, to, exerciseId }).success).toBe(valid);
  });

  it('covers two full years', () => {
    expect(PROGRESS_MAX_RANGE_DAYS).toBe(731);
  });
});
