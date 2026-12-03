'use client';

import { kgToLb } from '@gym/shared';
import type { UnitSystem } from '@gym/shared';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { formatShortDate } from '@/lib/format-date';
import { formatWeight, weightUnit } from '@/lib/weight';

import type { WeekPoint } from '../summaries';

import {
  AXIS_PROPS,
  GRID_PROPS,
  PLOT_HEIGHT,
  PLOT_MARGIN,
  PlotTooltip,
  axisNumberFormatter,
} from './plot-parts';

const BAR_MAX_WIDTH = 24;

export function VolumePlot({ points, units }: { points: WeekPoint[]; units: UnitSystem }) {
  const unit = weightUnit(units);
  const data = points.map((point) => ({
    ...point,
    value: units === 'METRIC' ? point.volumeKg : kgToLb(point.volumeKg),
  }));

  const formatNumber = axisNumberFormatter(data.map((point) => point.value));

  return (
    <ResponsiveContainer width="100%" height={PLOT_HEIGHT}>
      <BarChart data={data} margin={PLOT_MARGIN} barCategoryGap={2}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis
          {...AXIS_PROPS}
          dataKey="weekStart"
          minTickGap={24}
          tickFormatter={(weekStart: string) => formatShortDate(weekStart)}
        />
        <YAxis
          {...AXIS_PROPS}
          axisLine={false}
          width={64}
          tickFormatter={(value: number) => `${formatNumber(value)} ${unit}`}
        />
        <Tooltip
          cursor={{ fill: 'var(--muted)' }}
          isAnimationActive={false}
          content={({ active, payload }) => {
            const point = payload[0]?.payload as WeekPoint | undefined;
            if (!active || !point) return null;
            return (
              <PlotTooltip
                value={formatWeight(point.volumeKg, units, 0)}
                label={`Week of ${formatShortDate(point.weekStart)}`}
              />
            );
          }}
        />
        <Bar
          dataKey="value"
          fill="var(--chart-1)"
          maxBarSize={BAR_MAX_WIDTH}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
