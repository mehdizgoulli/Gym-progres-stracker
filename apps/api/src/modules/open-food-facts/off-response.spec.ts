import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  offProductResponseSchema,
  offSearchResponseSchema,
  toFoodInput,
  toOffProducts,
} from './off-response.js';

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));
const search = (hits: unknown[]) => toOffProducts(offSearchResponseSchema.parse({ hits }));
const product = (nutriments: unknown, fields: object = {}) =>
  toFoodInput(
    offProductResponseSchema.parse({ product: { product_name: 'Food', nutriments, ...fields } }),
  );

describe('search results', () => {
  it('reads a recorded answer', () => {
    const products = toOffProducts(offSearchResponseSchema.parse(fixture('search-greek-yogurt')));
    expect(products).toHaveLength(5);
    expect(products[1]).toEqual({
      code: '9310653102558',
      name: 'Chobani Greek Yogurt Passion Fruit',
      brand: 'chobani',
    });
    expect(products[4]?.brand).toBeNull();
  });

  it('skips what is unusable and keeps the rest', () => {
    const good = { code: '1234', product_name: 'Good' };
    const results = search([
      null,
      'text',
      { product_name: 'No code' },
      { code: '../../admin', product_name: 'Bad code' },
      { code: '1111', product_name: { $ne: null } },
      { code: '2222', product_name: '   ' },
      good,
      { ...good, product_name: 'Duplicate' },
      { code: '3333', product_name: 'Odd brand', brands: 42 },
    ]);
    expect(results).toEqual([
      { code: '1234', name: 'Duplicate', brand: null },
      { code: '3333', name: 'Odd brand', brand: null },
    ]);
  });

  it('cleans and shortens text, without leaving half an emoji', () => {
    const [long, odd] = search([
      { code: '1111', product_name: `${'x'.repeat(149)}🍕🍕` },
      { code: '2222', product_name: 'Line\n one\u0000\u0007 two', brands: ['xx:A', 'fr:B'] },
    ]);
    expect(long?.name).toBe('x'.repeat(149));
    expect(odd).toEqual({ code: '2222', name: 'Line one two', brand: 'A, B' });
  });
});

describe('products', () => {
  it('reads a recorded answer', () => {
    expect(toFoodInput(offProductResponseSchema.parse(fixture('product-nutella')))).toEqual({
      name: 'Nutella',
      brand: 'Ferrero, Nutella',
      per100g: { kcal: 539, proteinG: 6.3, carbsG: 57.5, fatG: 30.9 },
    });
  });

  it('accepts numbers as text, converts kilojoules, and keeps missing values unknown', () => {
    expect(product({ 'energy-kcal_100g': '250', proteins_100g: '3.333' })?.per100g).toEqual({
      kcal: 250,
      proteinG: 3.33,
      carbsG: null,
      fatG: null,
    });
    expect(product({ 'energy-kj_100g': 1000 })?.per100g.kcal).toBe(239.01);
    expect(product({ energy_100g: 418.4 })?.per100g.kcal).toBe(100);
  });

  it.each([
    ['no calories', { proteins_100g: 5 }],
    ['no nutriments', undefined],
    ['impossible calories', { 'energy-kcal_100g': 3700 }],
    ['negative values', { 'energy-kcal_100g': -5 }],
    ['more than 100 g in 100 g', { 'energy-kcal_100g': 400, fat_100g: 60, carbohydrates_100g: 60 }],
    ['nonsense', { 'energy-kcal_100g': 'lots' }],
  ])('refuses a product with %s', (_reason, nutriments) => {
    expect(product(nutriments)).toBeNull();
  });

  it('refuses a product without a name', () => {
    expect(product({ 'energy-kcal_100g': 100 }, { product_name: '' })).toBeNull();
  });
});
