import type { UnitSystem } from '@gym/shared';

import { MUSCLE_GROUP_LABELS } from '@/features/exercises';
import { formatWeight } from '@/lib/weight';

import type { MuscleTotal } from '../summaries';

export function MuscleBreakdown({ totals, units }: { totals: MuscleTotal[]; units: UnitSystem }) {
  const largest = Math.max(...totals.map((item) => item.volumeKg), 1);

  return (
    <section aria-label="Volume by muscle" className="space-y-4 rounded-md border bg-card p-4">
      <h2 className="text-lg font-semibold tracking-tight">Volume by muscle</h2>
      <ol className="space-y-2 text-sm">
        {totals.map(({ muscleGroup, volumeKg }) => (
          <li key={muscleGroup} className="grid grid-cols-[6rem_1fr_6rem] items-center gap-3">
            <span>{MUSCLE_GROUP_LABELS[muscleGroup]}</span>
            <span aria-hidden="true" className="h-3">
              <span
                className="block h-full rounded-r-sm bg-chart-1"
                style={{ width: `${(volumeKg / largest) * 100}%` }}
              />
            </span>
            <span className="text-right text-muted-foreground tabular-nums">
              {formatWeight(volumeKg, units, 0)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
