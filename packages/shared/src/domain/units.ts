/** Exact by definition. */
export const CM_PER_INCH = 2.54;

export function cmToInches(cm: number): number {
  return roundToTenth(cm / CM_PER_INCH);
}

export function inchesToCm(inches: number): number {
  return roundToTenth(inches * CM_PER_INCH);
}

/** Heights are stored and shown with one decimal. */
function roundToTenth(value: number): number {
  if (!Number.isFinite(value) || value < 0) throw new RangeError('Length must be positive');
  return Math.round(value * 10) / 10;
}
