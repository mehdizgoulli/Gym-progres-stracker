import { addDays, startOfIsoWeek } from '@gym/shared';
import type { ProgressRange } from '@gym/shared';

const DAYS_PER_WEEK = 7;

export const PERIOD_OPTIONS = [
  { weeks: 4, label: 'Last 4 weeks' },
  { weeks: 12, label: 'Last 12 weeks' },
  { weeks: 26, label: 'Last 6 months' },
  { weeks: 52, label: 'Last year' },
  { weeks: 104, label: 'Last 2 years' },
] as const;
export const DEFAULT_PERIOD_WEEKS = 12;

/** This week and the ones before it, starting on a Monday. */
export function rangeOfWeeks(weeks: number, today: string): ProgressRange {
  return { from: addDays(startOfIsoWeek(today), -DAYS_PER_WEEK * (weeks - 1)), to: today };
}
