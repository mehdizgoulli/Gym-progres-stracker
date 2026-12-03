import { cmToInches, inchesToCm } from '@gym/shared';
import type { UnitSystem } from '@gym/shared';

import { parseDecimal } from './parse-decimal';

export function lengthUnit(units: UnitSystem): 'cm' | 'in' {
  return units === 'METRIC' ? 'cm' : 'in';
}

export function lengthToText(cm: number | null, units: UnitSystem): string {
  if (cm === null || Number.isNaN(cm)) return '';
  return String(units === 'METRIC' ? cm : cmToInches(cm));
}

/** Centimetres from text in the user's unit; null when empty, NaN when invalid. */
export function textToLength(text: string, units: UnitSystem): number | null {
  const value = parseDecimal(text);
  if (value === null || Number.isNaN(value) || units === 'METRIC') return value;
  return inchesToCm(value);
}
