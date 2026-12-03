import type { Exercise, ProgressRange } from '@gym/shared';
import dynamic from 'next/dynamic';
import { useState } from 'react';

import { ChartCard, EmptyPlot } from '@/components/charts/chart-card';
import { QueryError } from '@/components/query-error';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { formatDate } from '@/lib/format-date';
import { displayWeight, formatWeight, weightUnit } from '@/lib/weight';

import { useStrengthTrend } from '../hooks';
import { summarizeStrength } from '../summaries';

// Recharts is large, so it is loaded after the page.
const TimePlot = dynamic(
  () => import('@/components/charts/time-plot').then((file) => file.TimePlot),
  { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> },
);

interface StrengthCardProps {
  friendId: string | undefined;
  /** Most trained first; the first one is shown until the user picks another. */
  exercises: [Exercise, ...Exercise[]];
  range: ProgressRange;
}

export function StrengthCard({ friendId, exercises, range }: StrengthCardProps) {
  const { units } = useUserSettings();
  const [pickedId, setPickedId] = useState(exercises[0].id);
  // The picked exercise can disappear when its last workout is deleted.
  const exercise = exercises.find((item) => item.id === pickedId) ?? exercises[0];
  const query = useStrengthTrend({ ...range, exerciseId: exercise.id }, friendId);

  if (query.isPending) return <Skeleton className="h-96 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;
  const trend = query.data;

  return (
    <ChartCard
      title="Estimated 1RM"
      className="tile-sky"
      summary={`${exercise.name}: ${summarizeStrength(trend, units)}`}
      isStale={query.isPlaceholderData}
      control={
        <Select
          aria-label="Exercise"
          className="w-56"
          value={exercise.id}
          onChange={(event) => {
            setPickedId(event.target.value);
          }}
        >
          {exercises.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      }
      table={{
        columns: ['Day', 'Estimated 1RM'],
        rows: trend.map(({ date, e1rmKg }) => [formatDate(date), formatWeight(e1rmKg, units, 1)]),
      }}
    >
      {trend.length === 0 ? (
        <EmptyPlot>No sets of {exercise.name} in this period. Try a longer one.</EmptyPlot>
      ) : (
        <TimePlot
          range={range}
          unit={weightUnit(units)}
          points={trend.map(({ date, e1rmKg }) => ({ date, value: displayWeight(e1rmKg, units) }))}
        />
      )}
    </ChartCard>
  );
}
