import { describe, expect, it } from 'vitest';

import { addDays, daysBetween, isoWeeksInRange, startOfIsoWeek, todayInTimezone } from './dates.js';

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

describe('calendar arithmetic', () => {
  it('crosses months, years, leap days and DST changes', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });

  it.each([
    ['2026-11-30', '2026-11-30'],
    ['2026-12-06', '2026-11-30'],
    ['2026-12-07', '2026-12-07'],
    ['2027-01-01', '2026-12-28'],
  ])('the week of %s starts on %s', (date, monday) => {
    expect(startOfIsoWeek(date)).toBe(monday);
  });

  it('lists every week a range touches', () => {
    expect(isoWeeksInRange('2026-11-18', '2026-12-01')).toEqual([
      '2026-11-16',
      '2026-11-23',
      '2026-11-30',
    ]);
    expect(isoWeeksInRange('2026-11-30', '2026-12-06')).toEqual(['2026-11-30']);
  });
});
