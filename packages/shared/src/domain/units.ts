import { roundKg } from './strength.js';

/** Exact by definition. */
export const CM_PER_INCH = 2.54;
export const KG_PER_LB = 0.45359237;

export function cmToInches(cm: number): number {
  return roundToTenth(cm / CM_PER_INCH);
}

export function inchesToCm(inches: number): number {
  return roundToTenth(inches * CM_PER_INCH);
}

/** One decimal, so plates of 2.5 lb survive the round trip through kilograms. */
export function kgToLb(kg: number): number {
  return roundToTenth(kg / KG_PER_LB);
}

/** Two decimals, the precision weights are stored with. */
export function lbToKg(lb: number): number {
  assertPositive(lb);
  return roundKg(lb * KG_PER_LB);
}

/** Heights are stored and shown with one decimal. */
function roundToTenth(value: number): number {
  assertPositive(value);
  return Math.round(value * 10) / 10;
}

function assertPositive(value: number): void {
  if (!Number.isFinite(value) || value < 0) throw new RangeError('Must not be negative');
}
