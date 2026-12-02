'use client';

import type { PersonalRecord, UnitSystem, WorkoutSession } from '@gym/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { FormError } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { errorMessage } from '@/lib/form-errors';
import { formatDate } from '@/lib/format-date';
import { formatWeight } from '@/lib/weight';

import { useDeleteSession } from '../hooks';

export function SessionDetail({ session }: { session: WorkoutSession }) {
  const { units } = useUserSettings();
  const recordCount = session.exercises.reduce((sum, item) => sum + item.records.length, 0);

  return (
    <article className="max-w-2xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight break-words">{session.name}</h1>
        <p className="text-sm text-muted-foreground">
          {formatDate(session.date)} · Volume {formatWeight(session.volumeKg, units, 0)}
        </p>
        {session.notes !== '' && (
          <p className="text-sm break-words whitespace-pre-wrap">{session.notes}</p>
        )}
      </header>
      {recordCount > 0 && (
        <p role="status" className="rounded-md border border-success p-3 text-sm font-medium">
          🏆 {recordCount} new {recordCount === 1 ? 'record' : 'records'} in this workout!
        </p>
      )}
      <ul aria-label="Exercises" className="space-y-4">
        {session.exercises.map((item) => (
          <ExerciseDetail key={item.exercise.id} item={item} units={units} />
        ))}
      </ul>
      <SessionActions session={session} />
    </article>
  );
}

function ExerciseDetail({
  item: { exercise, sets, records },
  units,
}: {
  item: WorkoutSession['exercises'][number];
  units: UnitSystem;
}) {
  const recordSetIds = new Set(records.map((record) => record.setId));

  return (
    <li className="space-y-2 rounded-md border p-4">
      <h2 className="font-medium break-words">{exercise.name}</h2>
      <ol className="space-y-1 text-sm">
        {sets.map((set, index) => (
          <li key={set.id} className="flex flex-wrap items-baseline gap-x-3">
            <span className="w-16 text-muted-foreground">
              {set.isWarmup ? 'Warm-up' : `Set ${index + 1}`}
            </span>
            <span>
              {set.weightKg > 0 && `${formatWeight(set.weightKg, units)} × `}
              {set.reps} {set.weightKg > 0 ? '' : 'reps'}
            </span>
            {set.rpe !== null && <span className="text-muted-foreground">RPE {set.rpe}</span>}
            {recordSetIds.has(set.id) && (
              <span className="rounded-sm bg-success px-1.5 text-xs font-medium text-background">
                PR
              </span>
            )}
          </li>
        ))}
      </ol>
      {records.length > 0 && (
        <ul aria-label={`Records for ${exercise.name}`} className="text-sm text-muted-foreground">
          {records.map((record) => (
            <li key={`${record.type}-${record.reps}`}>{describeRecord(record, units)}</li>
          ))}
        </ul>
      )}
    </li>
  );
}

function describeRecord(record: PersonalRecord, units: UnitSystem): string {
  const decimals = record.type === 'MAX_WEIGHT_AT_REPS' ? 2 : 1;
  const value = formatWeight(record.value, units, decimals);
  const previous = `(was ${formatWeight(record.previousValue, units, decimals)})`;
  switch (record.type) {
    case 'MAX_WEIGHT_AT_REPS':
      return `Heaviest for ${record.reps} ${record.reps === 1 ? 'rep' : 'reps'}: ${value} ${previous}`;
    case 'BEST_E1RM':
      return `Best estimated 1RM: ${value} ${previous}`;
    case 'BEST_SESSION_VOLUME':
      return `Most volume in a workout: ${value} ${previous}`;
  }
}

function SessionActions({ session }: { session: WorkoutSession }) {
  const router = useRouter();
  const remove = useDeleteSession();

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button variant="outline" asChild>
          <Link href={`/workouts/sessions/${session.id}/edit`}>Edit</Link>
        </Button>
        <Button
          variant="ghost"
          disabled={remove.isPending || remove.isSuccess}
          onClick={() => {
            if (!window.confirm(`Delete “${session.name}” of ${formatDate(session.date)}?`)) return;
            remove.mutate(session.id, {
              onSuccess: () => {
                router.push('/workouts');
              },
            });
          }}
        >
          Delete
        </Button>
      </div>
      <FormError message={remove.isError ? errorMessage(remove.error) : undefined} />
    </div>
  );
}
