import { describe, expect, it } from 'vitest';

import { formatWeight, textToWeight, weightToText } from './weight';

describe('weight input and display', () => {
  it.each([
    ['62,5', 'METRIC', 62.5],
    ['62.', 'METRIC', 62],
    ['135', 'IMPERIAL', 61.23],
    ['', 'IMPERIAL', null],
    ['abc', 'IMPERIAL', Number.NaN],
    ['-5', 'METRIC', Number.NaN],
  ] as const)('reads %j in %s as %s kg', (text, units, expected) => {
    expect(textToWeight(text, units)).toBe(expected);
  });

  it('shows back exactly what was typed', () => {
    expect(weightToText(textToWeight('132.5', 'IMPERIAL'), 'IMPERIAL')).toBe('132.5');
    expect(weightToText(61.25, 'METRIC')).toBe('61.25');
    expect(weightToText(null, 'METRIC')).toBe('');
  });

  it('formats for reading', () => {
    expect(formatWeight(12_345.5, 'METRIC', 0)).toBe('12,346 kg');
    expect(formatWeight(61.23, 'IMPERIAL')).toBe('135 lb');
  });
});
