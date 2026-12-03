const DECIMAL = /^\d{1,6}([.,]\d*)?$/;

/** Accepts a dot or a comma. Null when empty; NaN, which the shared schemas reject, if invalid. */
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  return DECIMAL.test(trimmed) ? Number(trimmed.replace(',', '.')) : Number.NaN;
}

/** The opposite of parseDecimal, for number inputs without a unit to convert. */
export function decimalToText(value: number | null): string {
  return value === null || Number.isNaN(value) ? '' : String(value);
}
