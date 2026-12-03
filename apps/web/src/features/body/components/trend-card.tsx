import type { BodyMetricType, ProgressRange } from '@gym/shared';
import dynamic from 'next/dynamic';

import { ChartCard, EmptyPlot } from '@/components/charts/chart-card';
import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { formatDate } from '@/lib/format-date';

import { useMetricTrend } from '../hooks';
import { BODY_METRIC_LABELS, isSmoothed, metricFormat, summarizeTrend } from '../metrics';

// Recharts is large, so it is loaded after the page.
const TimePlot = dynamic(
  () => import('@/components/charts/time-plot').then((file) => file.TimePlot),
  { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> },
);

interface TrendCardProps {
  type: BodyMetricType;
  range: ProgressRange;
  friendId?: string;
}

/** Without a friend id, our own. */
export function TrendCard({ type, range, friendId }: TrendCardProps) {
  const { units } = useUserSettings();
  const query = useMetricTrend({ ...range, type }, friendId);
  if (query.isPending) return <Skeleton className="h-96 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const trend = query.data;
  const { unit, toDisplay, format } = metricFormat(type, units);
  const showAverage = isSmoothed(trend);

  return (
    <ChartCard
      title={BODY_METRIC_LABELS[type]}
      className="tile-leaf"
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
        <EmptyPlot>
          {friendId === undefined
            ? 'Log a value to start your curve, or choose a longer period.'
            : 'Nothing logged in this period.'}
        </EmptyPlot>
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
