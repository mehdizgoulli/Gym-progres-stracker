import { E1RM_MAX_REPS, estimateOneRepMax } from './strength.js';

/** The best values so far of one exercise, as recorded before today's workout. */
export interface ExerciseBests {
  e1rmKg: number | null;
  /** Heaviest weight per rep count, keys are rep counts. */
  weightByReps: Readonly<Record<string, number>>;
}

export interface LiveRecord {
  kind: 'E1RM' | 'WEIGHT_AT_REPS';
  value: number;
  previousValue: number;
}

/**
 * Whether a set just logged beats a best, by the rules of computeRecordHistory(): a first value is only a
 * baseline, and the estimated 1RM counts more than the weight for a number of reps.
 */
export function liveRecord(
  { weightKg, reps }: { weightKg: number; reps: number },
  bests: ExerciseBests,
): LiveRecord | null {
  const e1rm = estimateOneRepMax(weightKg, reps);
  if (e1rm !== null && bests.e1rmKg !== null && e1rm > bests.e1rmKg) {
    return { kind: 'E1RM', value: e1rm, previousValue: bests.e1rmKg };
  }
  const previous = bests.weightByReps[String(reps)];
  if (reps <= E1RM_MAX_REPS && weightKg > 0 && previous !== undefined && weightKg > previous) {
    return { kind: 'WEIGHT_AT_REPS', value: weightKg, previousValue: previous };
  }
  return null;
}

/** The bests after this set, so that the same weight does not celebrate twice. */
export function withSet(
  { weightKg, reps }: { weightKg: number; reps: number },
  bests: ExerciseBests,
): ExerciseBests {
  const e1rm = estimateOneRepMax(weightKg, reps);
  const previous = bests.weightByReps[String(reps)] ?? 0;
  return {
    e1rmKg: e1rm === null ? bests.e1rmKg : Math.max(e1rm, bests.e1rmKg ?? 0),
    weightByReps:
      reps <= E1RM_MAX_REPS && weightKg > 0
        ? { ...bests.weightByReps, [String(reps)]: Math.max(weightKg, previous) }
        : bests.weightByReps,
  };
}
