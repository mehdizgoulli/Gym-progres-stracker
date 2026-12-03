import { describe, expect, it } from 'vitest';

import { bodyFormSchema, emptyMetricFields, toBodyInput } from './body-form';
import { metricFormat, summarizeTrend } from './metrics';

const day = (date: string, value: number, average = value) => ({ date, value, average });

describe('metricFormat', () => {
  it('uses the right unit for weight and for lengths', () => {
    expect(metricFormat('BODY_WEIGHT', 'METRIC').format(80.25)).toBe('80.3 kg');
    expect(metricFormat('BODY_WEIGHT', 'IMPERIAL').format(80)).toBe('176.4 lb');
    expect(metricFormat('WAIST', 'METRIC').format(82.5)).toBe('82.5 cm');
    expect(metricFormat('WAIST', 'IMPERIAL').format(82.6)).toBe('32.5 in');
  });

  it('gives back what was typed', () => {
    for (const type of ['BODY_WEIGHT', 'WAIST'] as const) {
      const { fromText, toText } = metricFormat(type, 'IMPERIAL');
      expect(toText(fromText('32,5'))).toBe('32.5');
    }
  });
});

describe('summarizeTrend', () => {
  it('compares averages, not single days', () => {
    const trend = [day('2026-11-02', 80), day('2026-11-05', 82, 81), day('2026-11-06', 78, 79.5)];
    expect(summarizeTrend('BODY_WEIGHT', trend, 'METRIC')).toBe(
      '79.5 kg on average in the week to Fri, Nov 6, 2026, down 0.5 kg since Mon, Nov 2, 2026.',
    );
  });

  it.each([
    [[], 'Nothing logged in this period.'],
    [[day('2026-11-02', 82)], '82 cm on Mon, Nov 2, 2026.'],
    [
      [day('2026-11-02', 82), day('2026-11-09', 83)],
      '83 cm on Mon, Nov 9, 2026, up 1 cm since Mon, Nov 2, 2026.',
    ],
    [
      [day('2026-11-02', 82), day('2026-11-09', 82)],
      '82 cm on Mon, Nov 9, 2026, unchanged since Mon, Nov 2, 2026.',
    ],
  ])('%j → %s', (trend, expected) => {
    expect(summarizeTrend('WAIST', trend, 'METRIC')).toBe(expected);
  });
});

describe('body form', () => {
  const fields = (values: object) => ({
    date: '2026-12-03',
    values: { ...emptyMetricFields(), ...values },
  });
  const errorPaths = (value: unknown) =>
    bodyFormSchema.safeParse(value).error?.issues.map((issue) => issue.path.join('.')) ?? [];

  it('sends only what was filled in', () => {
    const value = fields({ BODY_WEIGHT: 80, WAIST: 82.5 });
    expect(errorPaths(value)).toEqual([]);
    expect(toBodyInput(value).metrics).toEqual([
      { type: 'BODY_WEIGHT', value: 80 },
      { type: 'WAIST', value: 82.5 },
    ]);
  });

  it('points at the wrong field, and asks for at least one value', () => {
    expect(errorPaths(fields({ BODY_WEIGHT: 800, WAIST: Number.NaN }))).toEqual([
      'values.BODY_WEIGHT',
      'values.WAIST',
    ]);
    expect(errorPaths(fields({}))).toEqual(['values.root']);
  });
});
