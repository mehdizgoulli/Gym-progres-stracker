import { cmToInches, inchesToCm } from '@gym/shared';
import type { UnitSystem } from '@gym/shared';

import { parseDecimal } from '@/lib/parse-decimal';

export function formatHeight(heightCm: number | null, units: UnitSystem): string {
  if (heightCm === null || Number.isNaN(heightCm)) return '';
  return String(units === 'METRIC' ? heightCm : cmToInches(heightCm));
}

/** Centimetres from text in the user's unit; null when empty, NaN when invalid. */
export function parseHeight(text: string, units: UnitSystem): number | null {
  const value = parseDecimal(text);
  if (value === null || Number.isNaN(value) || units === 'METRIC') return value;
  return inchesToCm(value);
}
