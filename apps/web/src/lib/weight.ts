import { kgToLb, lbToKg } from '@gym/shared';
import type { UnitSystem } from '@gym/shared';

import { parseDecimal } from './parse-decimal';

export function weightUnit(units: UnitSystem): 'kg' | 'lb' {
  return units === 'METRIC' ? 'kg' : 'lb';
}

/** The bare number, exactly as it was typed. */
export function weightToText(weightKg: number | null, units: UnitSystem): string {
  if (weightKg === null || Number.isNaN(weightKg)) return '';
  return String(units === 'METRIC' ? weightKg : kgToLb(weightKg));
}

/** Kilograms from text in the user's unit; null when empty, NaN when invalid. */
export function textToWeight(text: string, units: UnitSystem): number | null {
  const value = parseDecimal(text);
  if (value === null || Number.isNaN(value) || units === 'METRIC') return value;
  return lbToKg(value);
}

/** For reading: thousands separators and at most `decimals` decimals, with the unit. */
export function formatWeight(weightKg: number, units: UnitSystem, decimals = 2): string {
  const value = units === 'METRIC' ? weightKg : kgToLb(weightKg);
  const text = new Intl.NumberFormat('en', { maximumFractionDigits: decimals }).format(value);
  return `${text} ${weightUnit(units)}`;
}
