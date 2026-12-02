/** Epley loses accuracy above this, so no estimate is made. */
export const E1RM_MAX_REPS = 12;
const EPLEY_DIVISOR = 30;

/**
 * Estimated one-rep max (Epley), or null when it would be meaningless: too many reps, or no
 * external load (an unweighted pull-up).
 */
export function estimateOneRepMax(weightKg: number, reps: number): number | null {
  assertSet(weightKg, reps);
  if (weightKg === 0 || reps > E1RM_MAX_REPS) return null;
  return reps === 1 ? weightKg : roundKg(weightKg * (1 + reps / EPLEY_DIVISOR));
}

export interface VolumeSet {
  weightKg: number;
  reps: number;
  isWarmup: boolean;
}

/** Total kilograms moved. Warm-up sets do not count. */
export function trainingVolume(sets: readonly VolumeSet[]): number {
  const total = sets.reduce((sum, { weightKg, reps, isWarmup }) => {
    assertSet(weightKg, reps);
    return isWarmup ? sum : sum + weightKg * reps;
  }, 0);
  return roundKg(total);
}

function assertSet(weightKg: number, reps: number): void {
  if (!Number.isFinite(weightKg) || weightKg < 0) throw new RangeError('Invalid weight');
  if (!Number.isInteger(reps) || reps < 1) throw new RangeError('Invalid reps');
}

/** Weights are stored with two decimals; rounding here also removes float noise. */
export function roundKg(value: number): number {
  return Math.round(value * 100) / 100;
}
