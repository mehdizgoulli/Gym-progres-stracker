'use client';

import type { UnitSystem, WorkoutSession } from '@gym/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Disc } from '@/components/discs';
import { FormError } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { confirmAction } from '@/lib/confirm';
import { describeRecord } from '@/lib/describe-record';
import { errorMessage } from '@/lib/form-errors';
import { formatDate } from '@/lib/format-date';
import { formatWeight } from '@/lib/weight';

import { useDeleteSession } from '../hooks';

interface SessionDetailProps {
  session: WorkoutSession;
  /** A friend's workout can only be looked at. */
  isReadOnly: boolean;
}

export function SessionDetail({ session, isReadOnly }: SessionDetailProps) {
  const { units } = useUserSettings();
  const recordCount = session.exercises.reduce((sum, item) => sum + item.records.length, 0);

  return (
    <article className="max-w-2xl space-y-6">
      <header className="space-y-2">
        <h1 className="heading-page break-words">{session.name}</h1>
        <p className="text-sm text-muted-foreground">
          {formatDate(session.date)} · Volume {formatWeight(session.volumeKg, units, 0)}
        </p>
        {session.notes !== '' && (
          <p className="text-sm break-words whitespace-pre-wrap">{session.notes}</p>
        )}
      </header>
      {recordCount > 0 && (
        <div className="surface tile-lemon relative overflow-hidden">
          <Disc color="party" className="absolute -top-16 -right-10 size-56" />
          <p
            role="status"
            className="relative pr-40 font-display text-3xl leading-none font-extrabold"
          >
            {recordCount} new {recordCount === 1 ? 'record' : 'records'}!
          </p>
        </div>
      )}
      <ul aria-label="Exercises" className="space-y-4">
        {session.exercises.map((item) => (
          <ExerciseDetail key={item.exercise.id} item={item} units={units} />
        ))}
      </ul>
      {!isReadOnly && <SessionActions session={session} />}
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
    <li className="surface space-y-2">
      <h2 className="heading-card break-words">{exercise.name}</h2>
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
              <span className="rounded-full bg-lemon px-2 py-0.5 text-xs font-bold text-ink">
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

function SessionActions({ session }: { session: WorkoutSession }) {
  const router = useRouter();
  const remove = useDeleteSession();
  const askToDelete = async () => {
    const isConfirmed = await confirmAction({
      title: `Delete “${session.name}”?`,
      description: `The workout of ${formatDate(session.date)} and its records will be gone.`,
      confirmLabel: 'Delete',
    });
    if (!isConfirmed) return;
    remove.mutate(session.id, {
      onSuccess: () => {
        router.push('/workouts');
      },
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button variant="outline" asChild>
          <Link href={`/workouts/sessions/${session.id}/edit`}>Edit</Link>
        </Button>
        <Button
          variant="ghost"
          isPending={remove.isPending}
          disabled={remove.isSuccess}
          onClick={() => void askToDelete()}
        >
          Delete
        </Button>
      </div>
      <FormError message={remove.isError ? errorMessage(remove.error) : undefined} />
    </div>
  );
}
