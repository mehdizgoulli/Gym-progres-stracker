'use client';

import { todayInTimezone } from '@gym/shared';
import Link from 'next/link';
import { useState } from 'react';

import { PeriodSelect } from '@/components/charts/period-select';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { DEFAULT_PERIOD_WEEKS, rangeOfWeeks } from '@/lib/period';

import { useTrainedExercises } from '../hooks';

import { RecordTimeline } from './record-timeline';
import { StrengthCard } from './strength-card';
import { VolumeCards } from './volume-card';

/** Without a friend id, our own. */
export function Dashboard({ friendId }: { friendId?: string }) {
  const { timezone } = useUserSettings();
  const [weeks, setWeeks] = useState<number>(DEFAULT_PERIOD_WEEKS);
  const exercises = useTrainedExercises(friendId);

  if (exercises.isPending) return <Skeleton className="h-96 w-full" />;
  if (exercises.isError) return <QueryError error={exercises.error} onRetry={exercises.refetch} />;

  const [first, ...others] = exercises.data;
  if (!first) return friendId === undefined ? <FirstSteps /> : <NothingYet />;
  const range = rangeOfWeeks(weeks, todayInTimezone(timezone, new Date()));

  return (
    <div className="space-y-6">
      <PeriodSelect weeks={weeks} onChange={setWeeks} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <StrengthCard friendId={friendId} exercises={[first, ...others]} range={range} />
        <VolumeCards friendId={friendId} range={range} />
        <RecordTimeline friendId={friendId} />
      </div>
    </div>
  );
}

function NothingYet() {
  return <p className="text-sm text-muted-foreground">No weights logged yet.</p>;
}

function FirstSteps() {
  return (
    <div className="space-y-4 rounded-xl border-2 border-dashed p-8 text-center">
      <p>Your strength, volume and records appear here once you have logged a workout.</p>
      <Button asChild>
        <Link href="/workouts/sessions/new">Log a workout</Link>
      </Button>
    </div>
  );
}
