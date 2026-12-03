import { kgToLb, lbToKg } from '@gym/shared';
import type { UnitSystem } from '@gym/shared';

import { parseDecimal } from './parse-decimal';

export function weightUnit(units: UnitSystem): 'kg' | 'lb' {
  return units === 'METRIC' ? 'kg' : 'lb';
}

/** The number in the user's unit, for charts. */
export function displayWeight(weightKg: number, units: UnitSystem): number {
  return units === 'METRIC' ? weightKg : kgToLb(weightKg);
}

/** The bare number, exactly as it was typed. */
export function weightToText(weightKg: number | null, units: UnitSystem): string {
  if (weightKg === null || Number.isNaN(weightKg)) return '';
  return String(displayWeight(weightKg, units));
}

/** Kilograms from text in the user's unit; null when empty, NaN when invalid. */
export function textToWeight(text: string, units: UnitSystem): number | null {
  const value = parseDecimal(text);
  if (value === null || Number.isNaN(value) || units === 'METRIC') return value;
  return lbToKg(value);
}

/** For reading: thousands separators and at most `decimals` decimals, with the unit. */
export function formatWeight(weightKg: number, units: UnitSystem, decimals = 2): string {
  const value = displayWeight(weightKg, units);
  const text = new Intl.NumberFormat('en', { maximumFractionDigits: decimals }).format(value);
  return `${text} ${weightUnit(units)}`;
}
