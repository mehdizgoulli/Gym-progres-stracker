import type { BodyMetricType } from '@gym/shared';

import { FormError } from '@/components/form-field';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { errorMessage } from '@/lib/form-errors';
import { formatDate } from '@/lib/format-date';

import { useDeleteMetric, useMetrics } from '../hooks';
import { BODY_METRIC_LABELS, metricFormat } from '../metrics';

export function MetricHistory({ type }: { type: BodyMetricType }) {
  return (
    <section aria-label="Logged values" className="space-y-4 rounded-md border bg-card p-4">
      <h2 className="text-lg font-semibold tracking-tight">
        {BODY_METRIC_LABELS[type]}: logged values
      </h2>
      <MetricItems type={type} />
    </section>
  );
}

function MetricItems({ type }: { type: BodyMetricType }) {
  const { units } = useUserSettings();
  const query = useMetrics(type);
  const remove = useDeleteMetric();
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const metrics = query.data.pages.flatMap((page) => page.items);
  if (metrics.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing logged yet.</p>;
  }
  const { format } = metricFormat(type, units);

  return (
    <div className="space-y-2">
      <FormError message={remove.isError ? errorMessage(remove.error) : undefined} />
      <ul className="max-h-80 divide-y overflow-y-auto text-sm">
        {metrics.map((metric) => (
          <li key={metric.id} className="flex items-center gap-4 py-1">
            <span className="flex-1 text-muted-foreground">{formatDate(metric.date)}</span>
            <span className="tabular-nums">{format(metric.value)}</span>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Delete ${format(metric.value)} of ${formatDate(metric.date)}`}
              disabled={remove.isPending}
              onClick={() => {
                const what = `${format(metric.value)} of ${formatDate(metric.date)}`;
                if (window.confirm(`Delete ${what}?`)) remove.mutate(metric.id);
              }}
            >
              Delete
            </Button>
          </li>
        ))}
      </ul>
      {query.hasNextPage && (
        <Button
          variant="ghost"
          size="sm"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Show more
        </Button>
      )}
    </div>
  );
}
