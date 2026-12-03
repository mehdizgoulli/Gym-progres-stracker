import { daysBetween } from './dates.js';

/** Long enough to hide daily swings in water and food, short enough to follow a real change. */
export const TREND_WINDOW_DAYS = 7;

export interface DatedValue {
  date: string;
  value: number;
}

/**
 * For each logged day, the average of the days logged in the window that ends on it. Days without a
 * value are skipped, not counted as zero. Expects ascending dates; rounds to two decimals.
 */
export function trailingAverage(
  points: readonly DatedValue[],
  windowDays: number = TREND_WINDOW_DAYS,
): number[] {
  return points.map(({ date }, index) => {
    const inWindow = points
      .slice(Math.max(0, index - windowDays + 1), index + 1)
      .filter((point) => daysBetween(point.date, date) < windowDays);
    const sum = inWindow.reduce((total, point) => total + point.value, 0);
    return Math.round((sum / inWindow.length) * 100) / 100;
  });
}
