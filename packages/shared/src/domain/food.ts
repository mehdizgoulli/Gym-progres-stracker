/** Null means that the source does not say, which is not the same as zero. */
export interface Nutrients {
  kcal: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

export type MacroName = 'proteinG' | 'carbsG' | 'fatG';
export const MACRO_NAMES: readonly MacroName[] = ['proteinG', 'carbsG', 'fatG'];

export interface NutrientTotals extends Record<MacroName, number> {
  kcal: number;
  /** Nutrients that at least one food does not declare, so the real total is higher. */
  incomplete: MacroName[];
}

/** What a portion contains, from values per 100 g. */
export function nutrientsForPortion(per100g: Nutrients, grams: number): Nutrients {
  if (!Number.isFinite(grams) || grams <= 0) throw new RangeError('Invalid portion');
  const scale = (value: number) => roundToTenth((value * grams) / 100);
  return {
    kcal: scale(per100g.kcal),
    proteinG: per100g.proteinG === null ? null : scale(per100g.proteinG),
    carbsG: per100g.carbsG === null ? null : scale(per100g.carbsG),
    fatG: per100g.fatG === null ? null : scale(per100g.fatG),
  };
}

export function sumNutrients(portions: readonly Nutrients[]): NutrientTotals {
  const sum = (name: keyof Nutrients) =>
    roundToTenth(portions.reduce((total, portion) => total + (portion[name] ?? 0), 0));
  return {
    kcal: sum('kcal'),
    proteinG: sum('proteinG'),
    carbsG: sum('carbsG'),
    fatG: sum('fatG'),
    incomplete: MACRO_NAMES.filter((name) => portions.some((portion) => portion[name] === null)),
  };
}

function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}
