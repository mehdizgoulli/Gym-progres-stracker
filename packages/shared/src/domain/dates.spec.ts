import { describe, expect, it } from 'vitest';

import { todayInTimezone } from './dates.js';

describe('todayInTimezone', () => {
  it.each([
    ['2026-12-02T23:30:00Z', 'Africa/Tunis', '2026-12-03'],
    ['2026-12-02T23:30:00Z', 'UTC', '2026-12-02'],
    ['2026-12-02T04:30:00Z', 'America/New_York', '2026-12-01'],
    ['2026-12-31T12:00:00Z', 'Pacific/Kiritimati', '2027-01-01'],
  ])('at %s in %s it is %s', (now, timezone, expected) => {
    expect(todayInTimezone(timezone, new Date(now))).toBe(expected);
  });
});
