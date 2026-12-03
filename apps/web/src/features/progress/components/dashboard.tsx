'use client';

import { todayInTimezone } from '@gym/shared';
import Link from 'next/link';
import { useState } from 'react';

import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserSettings } from '@/lib/auth/use-user-settings';

import { useTrainedExercises } from '../hooks';
import { DEFAULT_RANGE_WEEKS, RANGE_OPTIONS, rangeOfWeeks } from '../range';

import { RecordTimeline } from './record-timeline';
import { StrengthCard } from './strength-card';
import { VolumeCards } from './volume-card';

export function Dashboard() {
  const { timezone } = useUserSettings();
  const [weeks, setWeeks] = useState(DEFAULT_RANGE_WEEKS);
  const exercises = useTrainedExercises();

  if (exercises.isPending) return <Skeleton className="h-96 w-full" />;
  if (exercises.isError) return <QueryError error={exercises.error} onRetry={exercises.refetch} />;

  const [first, ...others] = exercises.data;
  if (!first) return <FirstSteps />;
  const range = rangeOfWeeks(weeks, todayInTimezone(timezone, new Date()));

  return (
    <div className="space-y-6">
      <Select
        aria-label="Period"
        className="w-44"
        value={weeks}
        onChange={(event) => {
          setWeeks(Number(event.target.value));
        }}
      >
        {RANGE_OPTIONS.map((option) => (
          <option key={option.weeks} value={option.weeks}>
            {option.label}
          </option>
        ))}
      </Select>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <StrengthCard exercises={[first, ...others]} range={range} />
        <VolumeCards range={range} />
        <RecordTimeline />
      </div>
    </div>
  );
}

function FirstSteps() {
  return (
    <div className="space-y-4 rounded-md border border-dashed p-8 text-center">
      <p>Your strength, volume and records appear here once you have logged a workout.</p>
      <Button asChild>
        <Link href="/workouts/sessions/new">Log a workout</Link>
      </Button>
    </div>
  );
}
