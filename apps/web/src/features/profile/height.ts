import { cmToInches, inchesToCm } from '@gym/shared';
import type { UnitSystem } from '@gym/shared';

const DECIMAL = /^\d{1,3}([.,]\d+)?$/;

export function formatHeight(heightCm: number | null, units: UnitSystem): string {
  if (heightCm === null) return '';
  return String(units === 'METRIC' ? heightCm : cmToInches(heightCm));
}

/** Accepts a dot or a comma. Returns cm, null when empty, or NaN (which the shared schema rejects). */
export function parseHeight(text: string, units: UnitSystem): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  if (!DECIMAL.test(trimmed)) return Number.NaN;
  const value = Number(trimmed.replace(',', '.'));
  return units === 'METRIC' ? value : inchesToCm(value);
}
