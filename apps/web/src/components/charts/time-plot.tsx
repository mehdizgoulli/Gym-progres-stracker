'use client';

import type { ProgressRange } from '@gym/shared';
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

import {
  AXIS_PROPS,
  GRID_PROPS,
  PLOT_HEIGHT,
  PLOT_MARGIN,
  PlotTooltip,
  axisNumberFormatter,
  niceTicks,
} from './plot-parts';

/** Above this, dots would merge into a thick line. */
const MAX_DOTS = 40;
const X_TICKS = 5;

const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);
const toDate = (time: number) => new Date(time).toISOString().slice(0, 10);

export interface TimePoint {
  date: string;
  /** In the unit that is displayed. */
  value: number;
  /** When given, this is the line, and the values become quiet dots behind it. */
  average?: number;
}

interface TimePlotProps {
  points: TimePoint[];
  range: ProgressRange;
  unit: string;
}

/** A value over time. The axis is a real time axis: a break of three weeks looks like one. */
export function TimePlot({ points, range, unit }: TimePlotProps) {
  const data = points.map((point) => ({ ...point, time: toTime(point.date) }));
  const hasAverage = points.some((point) => point.average !== undefined);
  const formatNumber = axisNumberFormatter(points.map((point) => point.value));
  const yTicks = niceTicks(points.map((point) => point.value));
  const withUnit = (value: number) => `${formatNumber(value)} ${unit}`;
  const [start, end] = [toTime(range.from), toTime(range.to)];
  const ticks = Array.from(
    { length: X_TICKS },
    (_, index) => start + ((end - start) * index) / (X_TICKS - 1),
  );
  const strongDot = { fill: 'var(--chart-1)', stroke: 'var(--card)', strokeWidth: 2 };

  return (
    <div className="space-y-2">
      {hasAverage && <AverageLegend />}
      <ResponsiveContainer width="100%" height={PLOT_HEIGHT}>
        <LineChart data={data} margin={PLOT_MARGIN}>
          <CartesianGrid {...GRID_PROPS} />
          <XAxis
            {...AXIS_PROPS}
            dataKey="time"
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
            domain={[yTicks[0] ?? 0, yTicks.at(-1) ?? 1]}
            ticks={yTicks}
            tickFormatter={withUnit}
          />
          <Tooltip
            cursor={{ stroke: 'var(--muted-foreground)', strokeWidth: 1 }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload[0]?.payload as TimePoint | undefined;
              if (!active || !point) return null;
              const average =
                point.average === undefined ? '' : ` · average ${withUnit(point.average)}`;
              return (
                <PlotTooltip
                  value={withUnit(point.value)}
                  label={`${formatDate(point.date)}${average}`}
                />
              );
            }}
          />
          {hasAverage && (
            <Line
              dataKey="value"
              stroke="none"
              isAnimationActive={false}
              dot={{ r: 2.5, fill: 'var(--muted-foreground)', stroke: 'none' }}
              activeDot={{ r: 4, fill: 'var(--muted-foreground)', stroke: 'none' }}
            />
          )}
          <Line
            dataKey={hasAverage ? 'average' : 'value'}
            type="linear"
            stroke="var(--chart-1)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            isAnimationActive={false}
            dot={!hasAverage && data.length <= MAX_DOTS ? { r: 4, ...strongDot } : false}
            activeDot={{ r: 6, ...strongDot }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function AverageLegend() {
  return (
    <ul className="flex gap-4 text-xs text-muted-foreground">
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-chart-1" />
        7-day average
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-muted-foreground" />
        Measured
      </li>
    </ul>
  );
}
