import type { Food, Nutrients } from '@gym/shared';

const NUMBER = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });

export const formatWhole = (value: number): string => NUMBER.format(value);

/** "139 kcal · 31 g protein · ? carbs · 1 g fat" */
export function describeNutrients({ kcal, proteinG, carbsG, fatG }: Nutrients): string {
  const macro = (value: number | null, name: string) =>
    value === null ? `${name} unknown` : `${formatWhole(value)} g ${name}`;
  return [
    `${formatWhole(kcal)} kcal`,
    macro(proteinG, 'protein'),
    macro(carbsG, 'carbs'),
    macro(fatG, 'fat'),
  ].join(' · ');
}

export function foodLabel({ name, brand }: Pick<Food, 'name' | 'brand'>): string {
  return brand === null ? name : `${name} (${brand})`;
}
