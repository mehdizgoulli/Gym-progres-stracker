'use client';

import { kgToLb } from '@gym/shared';
import type { ProgressRange, StrengthTrend, UnitSystem } from '@gym/shared';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { formatDate, formatShortDate } from '@/lib/format-date';
import { weightUnit } from '@/lib/weight';

import {
  AXIS_PROPS,
  GRID_PROPS,
  PLOT_HEIGHT,
  PLOT_MARGIN,
  PlotTooltip,
  axisNumberFormatter,
} from './plot-parts';

/** Above this, dots would merge into a thick line. */
const MAX_DOTS = 40;
const X_TICKS = 5;

const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);
const toDate = (time: number) => new Date(time).toISOString().slice(0, 10);

interface StrengthPlotProps {
  trend: StrengthTrend;
  range: ProgressRange;
  units: UnitSystem;
}

export function StrengthPlot({ trend, range, units }: StrengthPlotProps) {
  const unit = weightUnit(units);
  const data = trend.map(({ date, e1rmKg }) => ({
    time: toTime(date),
    value: units === 'METRIC' ? e1rmKg : kgToLb(e1rmKg),
  }));
  const [start, end] = [toTime(range.from), toTime(range.to)];
  const ticks = Array.from(
    { length: X_TICKS },
    (_, index) => start + ((end - start) * index) / (X_TICKS - 1),
  );

  const formatNumber = axisNumberFormatter(data.map((point) => point.value));

  return (
    <ResponsiveContainer width="100%" height={PLOT_HEIGHT}>
      <LineChart data={data} margin={PLOT_MARGIN}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis
          {...AXIS_PROPS}
          dataKey="time"
          // A real time axis: a three-week break must look longer than three days.
          type="number"
          scale="time"
          domain={[start, end]}
          ticks={ticks}
          tickFormatter={(time: number) => formatShortDate(toDate(time))}
        />
        <YAxis
          {...AXIS_PROPS}
          axisLine={false}
          width={64}
          domain={['auto', 'auto']}
          tickFormatter={(value: number) => `${formatNumber(value)} ${unit}`}
        />
        <Tooltip
          cursor={{ stroke: 'var(--muted-foreground)', strokeWidth: 1 }}
          isAnimationActive={false}
          content={({ active, payload }) => {
            const point = payload[0]?.payload as (typeof data)[number] | undefined;
            if (!active || !point) return null;
            return (
              <PlotTooltip
                value={`${formatNumber(point.value)} ${unit}`}
                label={formatDate(toDate(point.time))}
              />
            );
          }}
        />
        <Line
          dataKey="value"
          type="linear"
          stroke="var(--chart-1)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          isAnimationActive={false}
          dot={
            data.length <= MAX_DOTS
              ? { r: 4, fill: 'var(--chart-1)', stroke: 'var(--card)', strokeWidth: 2 }
              : false
          }
          activeDot={{ r: 6, fill: 'var(--chart-1)', stroke: 'var(--card)', strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
