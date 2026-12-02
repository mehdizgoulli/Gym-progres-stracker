const DECIMAL = /^\d{1,6}([.,]\d*)?$/;

/** Accepts a dot or a comma. Null when empty; NaN, which the shared schemas reject, if invalid. */
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  return DECIMAL.test(trimmed) ? Number(trimmed.replace(',', '.')) : Number.NaN;
}
