import type { UnitSystem } from '../schemas/user.js';

import { kgToLb } from './units.js';

export interface PlateSet {
  barWeight: number;
  /** Heaviest first. */
  plates: readonly number[];
}

/** Standard bars and plates of a gym, in the unit the user reads. */
export const PLATE_SETS: Record<UnitSystem, PlateSet> = {
  METRIC: { barWeight: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25] },
  IMPERIAL: { barWeight: 45, plates: [45, 35, 25, 10, 5, 2.5] },
};

export interface PlateLoad {
  /** On each side, heaviest first. Empty for the bar alone or less. */
  perSide: number[];
  /** What the plates cannot make up, on each side. 0 when the weight is exact. */
  missingPerSide: number;
}

/** Heaviest plates first, which is also the fewest plates for a standard set. */
export function platesPerSide(total: number, { barWeight, plates }: PlateSet): PlateLoad {
  let rest = Math.max(0, (total - barWeight) / 2);
  const perSide: number[] = [];
  for (const plate of plates) {
    // A small tolerance, because kilograms converted to pounds are not exact.
    while (rest + 0.01 >= plate) {
      perSide.push(plate);
      rest -= plate;
    }
  }
  return { perSide, missingPerSide: Math.round(rest * 100) / 100 };
}

/** In the unit the user reads, from kilograms as stored. */
export function platesFor(weightKg: number, units: UnitSystem): PlateLoad {
  const total = units === 'METRIC' ? weightKg : kgToLb(weightKg);
  return platesPerSide(total, PLATE_SETS[units]);
}

/** Exercises that are done with a loaded bar, from their name; others can show plates on request. */
export function usesBarbell(exerciseName: string): boolean {
  return /\b(barbell|deadlift)\b/i.test(exerciseName);
}
