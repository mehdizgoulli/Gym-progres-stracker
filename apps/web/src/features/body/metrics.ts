import { cmToInches } from '@gym/shared';
import type { BodyMetricTrend, BodyMetricType, UnitSystem } from '@gym/shared';

import { formatDate } from '@/lib/format-date';
import { lengthToText, lengthUnit, textToLength } from '@/lib/length';
import { displayWeight, textToWeight, weightToText, weightUnit } from '@/lib/weight';

export const BODY_METRIC_LABELS: Record<BodyMetricType, string> = {
  BODY_WEIGHT: 'Body weight',
  WAIST: 'Waist',
  CHEST: 'Chest',
  HIPS: 'Hips',
  SHOULDERS: 'Shoulders',
  NECK: 'Neck',
  UPPER_ARM: 'Upper arm',
  FOREARM: 'Forearm',
  THIGH: 'Thigh',
  CALF: 'Calf',
};

/** Reads and writes one type of metric in the user's unit. */
export function metricFormat(type: BodyMetricType, units: UnitSystem) {
  const isWeight = type === 'BODY_WEIGHT';
  const unit = isWeight ? weightUnit(units) : lengthUnit(units);
  const toDisplay = (value: number) => {
    if (isWeight) return displayWeight(value, units);
    return units === 'METRIC' ? value : cmToInches(value);
  };
  return {
    unit,
    toDisplay,
    toText: (value: number | null) =>
      isWeight ? weightToText(value, units) : lengthToText(value, units),
    fromText: (text: string) => (isWeight ? textToWeight(text, units) : textToLength(text, units)),
    /** With the unit and at most one decimal. */
    format: (value: number) => `${Number(toDisplay(value).toFixed(1))} ${unit}`,
  };
}

/** Compares averages, so that one heavy dinner does not decide whether the trend goes up or down. */
export function summarizeTrend(
  type: BodyMetricType,
  trend: BodyMetricTrend,
  units: UnitSystem,
): string {
  const { format } = metricFormat(type, units);
  const first = trend[0];
  const last = trend.at(-1);
  if (!first || !last) return 'Nothing logged in this period.';
  const current = isSmoothed(trend)
    ? `${format(last.average)} on average in the week to ${formatDate(last.date)}`
    : `${format(last.value)} on ${formatDate(last.date)}`;
  if (first === last) return `${current}.`;

  const change = last.average - first.average;
  const since = `since ${formatDate(first.date)}`;
  if (format(Math.abs(change)) === format(0)) return `${current}, unchanged ${since}.`;
  return `${current}, ${change > 0 ? 'up' : 'down'} ${format(Math.abs(change))} ${since}.`;
}

/** With values a week or more apart the average is the value, so a second line adds nothing. */
export function isSmoothed(trend: BodyMetricTrend): boolean {
  return trend.some((point) => point.average !== point.value);
}
