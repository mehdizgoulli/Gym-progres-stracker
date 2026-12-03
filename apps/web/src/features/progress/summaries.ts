import { muscleGroupSchema, roundKg } from '@gym/shared';
import type { MuscleGroup, StrengthTrend, UnitSystem, WeeklyVolume } from '@gym/shared';

import { formatDate } from '@/lib/format-date';
import { formatWeight } from '@/lib/weight';

/** Says in words what the line shows, for everyone and for screen readers in particular. */
export function summarizeStrength(trend: StrengthTrend, units: UnitSystem): string {
  const first = trend[0];
  const last = trend.at(-1);
  if (!first || !last) return 'No sets in this period.';
  const latest = formatWeight(last.e1rmKg, units, 1);
  if (first === last) return `${latest} on ${formatDate(last.date)}, the only day in this period.`;

  const change = roundKg(last.e1rmKg - first.e1rmKg);
  const since = `since ${formatDate(first.date)}`;
  if (change === 0) return `${latest}, unchanged ${since}.`;
  const direction = change > 0 ? 'up' : 'down';
  return `${latest}, ${direction} ${formatWeight(Math.abs(change), units, 1)} ${since}.`;
}

export interface WeekPoint {
  weekStart: string;
  volumeKg: number;
}

export function toWeekPoints(
  weeks: WeeklyVolume,
  muscleGroup: MuscleGroup | undefined,
): WeekPoint[] {
  return weeks.map(({ weekStart, totalKg, byMuscleGroup }) => ({
    weekStart,
    volumeKg: muscleGroup === undefined ? totalKg : (byMuscleGroup[muscleGroup] ?? 0),
  }));
}

/** The current week is left out of the average, because it is not over yet. */
export function summarizeVolume(points: WeekPoint[], units: UnitSystem): string {
  const current = points.at(-1);
  const complete = points.slice(0, -1);
  if (!current || complete.length === 0) return 'No volume in this period.';
  const average = complete.reduce((sum, week) => sum + week.volumeKg, 0) / complete.length;
  const before =
    complete.length === 1 ? 'The week before' : `Average of the ${complete.length} weeks before`;
  return `${formatWeight(current.volumeKg, units, 0)} so far this week. ${before}: ${formatWeight(average, units, 0)}.`;
}

export interface MuscleTotal {
  muscleGroup: MuscleGroup;
  volumeKg: number;
}

/** Every muscle group, most trained first; the neglected ones are the point of the list. */
export function totalsByMuscle(weeks: WeeklyVolume): MuscleTotal[] {
  return muscleGroupSchema.options
    .map((muscleGroup) => ({
      muscleGroup,
      volumeKg: roundKg(
        weeks.reduce((sum, week) => sum + (week.byMuscleGroup[muscleGroup] ?? 0), 0),
      ),
    }))
    .sort((a, b) => b.volumeKg - a.volumeKg);
}
