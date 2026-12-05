import { estimateOneRepMax } from '@gym/shared';
import type { LoggedSet } from '@gym/shared';

const strengthOf = ({ weightKg, reps }: LoggedSet) => estimateOneRepMax(weightKg, reps) ?? 0;

/** The set to beat: the highest estimated 1RM, or without weights the most reps. Warm-ups never count. */
export function bestSet(sets: readonly LoggedSet[]): LoggedSet | undefined {
  return sets
    .filter((set) => !set.isWarmup)
    .sort((a, b) => strengthOf(b) - strengthOf(a) || b.weightKg - a.weightKg || b.reps - a.reps)[0];
}
