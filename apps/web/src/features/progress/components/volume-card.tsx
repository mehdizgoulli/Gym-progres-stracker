import { muscleGroupSchema } from '@gym/shared';
import type { MuscleGroup, ProgressRange } from '@gym/shared';
import dynamic from 'next/dynamic';
import { useState } from 'react';

import { ChartCard, EmptyPlot } from '@/components/charts/chart-card';
import { QueryError } from '@/components/query-error';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { MUSCLE_GROUP_LABELS } from '@/features/exercises';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { formatDate } from '@/lib/format-date';
import { formatWeight } from '@/lib/weight';

import { useWeeklyVolume } from '../hooks';
import { summarizeVolume, toWeekPoints, totalsByMuscle } from '../summaries';

import { MuscleBreakdown } from './muscle-breakdown';

const VolumePlot = dynamic(() => import('./volume-plot').then((file) => file.VolumePlot), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full" />,
});

/** The weekly chart and the muscle ranking, which are two views of the same numbers. */
export function VolumeCards({
  friendId,
  range,
}: {
  friendId: string | undefined;
  range: ProgressRange;
}) {
  const { units } = useUserSettings();
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>();
  const query = useWeeklyVolume(range, friendId);

  if (query.isPending) return <Skeleton className="h-96 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;
  const points = toWeekPoints(query.data, muscleGroup);

  return (
    <>
      <ChartCard
        title="Weekly volume"
        summary={summarizeVolume(points, units)}
        isStale={query.isPlaceholderData}
        control={
          <Select
            aria-label="Muscle"
            className="w-40"
            value={muscleGroup ?? ''}
            onChange={(event) => {
              setMuscleGroup(muscleGroupSchema.safeParse(event.target.value).data);
            }}
          >
            <option value="">All muscles</option>
            {muscleGroupSchema.options.map((group) => (
              <option key={group} value={group}>
                {MUSCLE_GROUP_LABELS[group]}
              </option>
            ))}
          </Select>
        }
        table={{
          columns: ['Week of', 'Volume'],
          rows: points.map(({ weekStart, volumeKg }) => [
            formatDate(weekStart),
            formatWeight(volumeKg, units, 0),
          ]),
        }}
      >
        {points.every((point) => point.volumeKg === 0) ? (
          <EmptyPlot>No volume in this period.</EmptyPlot>
        ) : (
          <VolumePlot points={points} units={units} />
        )}
      </ChartCard>
      <MuscleBreakdown totals={totalsByMuscle(query.data)} units={units} />
    </>
  );
}
