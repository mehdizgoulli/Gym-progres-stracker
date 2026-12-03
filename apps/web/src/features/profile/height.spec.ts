import { describe, expect, it } from 'vitest';

import { formatHeight, parseHeight } from './height';

describe('parseHeight', () => {
  it.each([
    ['180', 'METRIC', 180],
    ['168,5', 'METRIC', 168.5],
    [' 168.5 ', 'METRIC', 168.5],
    ['70', 'IMPERIAL', 177.8],
    ['', 'METRIC', null],
    ['abc', 'METRIC', Number.NaN],
    ['-5', 'METRIC', Number.NaN],
    ['1e2', 'METRIC', Number.NaN],
  ] as const)('%j in %s → %s', (text, units, expected) => {
    expect(parseHeight(text, units)).toBe(expected);
  });
});

describe('formatHeight', () => {
  it('shows the value in the chosen unit', () => {
    expect(formatHeight(180, 'METRIC')).toBe('180');
    expect(formatHeight(180, 'IMPERIAL')).toBe('70.9');
    expect(formatHeight(null, 'METRIC')).toBe('');
  });
});
