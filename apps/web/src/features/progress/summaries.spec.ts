import { describe, expect, it } from 'vitest';

import { rangeOfWeeks } from './range';
import { summarizeStrength, summarizeVolume, toWeekPoints, totalsByMuscle } from './summaries';

const day = (date: string, e1rmKg: number) => ({ date, e1rmKg });
const week = (weekStart: string, byMuscleGroup: { CHEST?: number; BACK?: number }) => ({
  weekStart,
  byMuscleGroup,
  totalKg: (byMuscleGroup.CHEST ?? 0) + (byMuscleGroup.BACK ?? 0),
});

describe('rangeOfWeeks', () => {
  it('starts on a Monday and includes the current week', () => {
    expect(rangeOfWeeks(4, '2026-12-03')).toEqual({ from: '2026-11-09', to: '2026-12-03' });
    expect(rangeOfWeeks(1, '2026-11-30')).toEqual({ from: '2026-11-30', to: '2026-11-30' });
  });
});

describe('summarizeStrength', () => {
  it.each([
    [[], 'No sets in this period.'],
    [[day('2026-11-02', 100)], '100 kg on Mon, Nov 2, 2026, the only day in this period.'],
    [
      [day('2026-11-02', 100), day('2026-11-05', 130), day('2026-11-09', 112.5)],
      '112.5 kg, up 12.5 kg since Mon, Nov 2, 2026.',
    ],
    [[day('2026-11-02', 100), day('2026-11-09', 95)], '95 kg, down 5 kg since Mon, Nov 2, 2026.'],
    [[day('2026-11-02', 100), day('2026-11-09', 100)], '100 kg, unchanged since Mon, Nov 2, 2026.'],
  ])('%j → %s', (trend, expected) => {
    expect(summarizeStrength(trend, 'METRIC')).toBe(expected);
  });

  it('uses pounds for imperial users', () => {
    expect(summarizeStrength([day('2026-11-02', 61.23)], 'IMPERIAL')).toMatch(/^135 lb/);
  });
});

describe('weekly volume', () => {
  const weeks = [
    week('2026-11-16', { CHEST: 1000, BACK: 500 }),
    week('2026-11-23', { BACK: 2500 }),
    week('2026-11-30', { CHEST: 200 }),
  ];

  it('can be narrowed to one muscle', () => {
    expect(toWeekPoints(weeks, undefined).map((p) => p.volumeKg)).toEqual([1500, 2500, 200]);
    expect(toWeekPoints(weeks, 'CHEST').map((p) => p.volumeKg)).toEqual([1000, 0, 200]);
  });

  it('keeps the unfinished week out of the average', () => {
    expect(summarizeVolume(toWeekPoints(weeks, undefined), 'METRIC')).toBe(
      '200 kg so far this week. Average of the 2 weeks before: 2,000 kg.',
    );
  });

  it('ranks muscles and keeps the untrained ones', () => {
    const totals = totalsByMuscle(weeks);
    expect(totals.slice(0, 3)).toMatchObject([
      { muscleGroup: 'BACK', volumeKg: 3000 },
      { muscleGroup: 'CHEST', volumeKg: 1200 },
      { volumeKg: 0 },
    ]);
    expect(totals).toHaveLength(11);
  });
});
