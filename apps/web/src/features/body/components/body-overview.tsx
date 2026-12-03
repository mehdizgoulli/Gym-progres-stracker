'use client';

import { bodyMetricTypeSchema, todayInTimezone } from '@gym/shared';
import type { BodyMetricType, ProgressRange } from '@gym/shared';
import dynamic from 'next/dynamic';
import { useState } from 'react';

import { ChartCard, EmptyPlot } from '@/components/charts/chart-card';
import { PeriodSelect } from '@/components/charts/period-select';
import { QueryError } from '@/components/query-error';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { formatDate } from '@/lib/format-date';
import { DEFAULT_PERIOD_WEEKS, rangeOfWeeks } from '@/lib/period';

import { useMetricTrend } from '../hooks';
import { BODY_METRIC_LABELS, isSmoothed, metricFormat, summarizeTrend } from '../metrics';

import { BodyEntryForm } from './body-entry-form';
import { MetricHistory } from './metric-history';

// Recharts is large, so it is loaded after the page.
const TimePlot = dynamic(
  () => import('@/components/charts/time-plot').then((file) => file.TimePlot),
  { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> },
);

export function BodyOverview() {
  const { timezone } = useUserSettings();
  const [weeks, setWeeks] = useState<number>(DEFAULT_PERIOD_WEEKS);
  const [type, setType] = useState<BodyMetricType>('BODY_WEIGHT');

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
      <BodyEntryForm />
      <div className="min-w-0 space-y-6">
        <div className="flex flex-wrap gap-2">
          <PeriodSelect weeks={weeks} onChange={setWeeks} />
          <Select
            aria-label="Measurement"
            className="w-40"
            value={type}
            onChange={(event) => {
              setType(bodyMetricTypeSchema.parse(event.target.value));
            }}
          >
            {bodyMetricTypeSchema.options.map((option) => (
              <option key={option} value={option}>
                {BODY_METRIC_LABELS[option]}
              </option>
            ))}
          </Select>
        </div>
        <TrendCard type={type} range={rangeOfWeeks(weeks, todayInTimezone(timezone, new Date()))} />
        <MetricHistory type={type} />
      </div>
    </div>
  );
}

function TrendCard({ type, range }: { type: BodyMetricType; range: ProgressRange }) {
  const { units } = useUserSettings();
  const query = useMetricTrend({ ...range, type });
  if (query.isPending) return <Skeleton className="h-96 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const trend = query.data;
  const { unit, toDisplay, format } = metricFormat(type, units);
  const showAverage = isSmoothed(trend);

  return (
    <ChartCard
      title={BODY_METRIC_LABELS[type]}
      summary={summarizeTrend(type, trend, units)}
      isStale={query.isPlaceholderData}
      control={null}
      table={{
        columns: ['Day', 'Value'],
        rows: trend.map(({ date, value, average }) => [
          formatDate(date),
          showAverage ? `${format(value)} (average ${format(average)})` : format(value),
        ]),
      }}
    >
      {trend.length === 0 ? (
        <EmptyPlot>Log a value to start your curve, or choose a longer period.</EmptyPlot>
      ) : (
        <TimePlot
          range={range}
          unit={unit}
          points={trend.map(({ date, value, average }) => ({
            date,
            value: toDisplay(value),
            ...(showAverage ? { average: toDisplay(average) } : {}),
          }))}
        />
      )}
    </ChartCard>
  );
}
