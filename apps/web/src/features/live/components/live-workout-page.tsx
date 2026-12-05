'use client';

import { todayInTimezone } from '@gym/shared';
import { useEffect, useState } from 'react';

import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { useLastPerformances } from '@/features/sessions';
import { useTemplate } from '@/features/templates';
import { useSession } from '@/lib/auth/use-session';
import { useUserSettings } from '@/lib/auth/use-user-settings';

import { saveLiveWorkout, useLiveWorkout } from '../live-store';
import { startWorkout } from '../live-workout';

import { LiveView } from './live-view';

/** A workout in progress always wins: starting another would throw it away. */
export function LiveWorkoutPage({ templateId }: { templateId: string | undefined }) {
  const session = useSession();
  const userId = session.status === 'authenticated' ? session.user.id : null;
  const { workout, dispatch } = useLiveWorkout(userId);
  const [hasEnded, setHasEnded] = useState(false);
  if (userId === null || hasEnded) return null;
  if (workout) {
    return (
      <LiveView
        userId={userId}
        workout={workout}
        dispatch={dispatch}
        onEnd={() => {
          setHasEnded(true);
        }}
      />
    );
  }
  if (templateId !== undefined)
    return <StartFromTemplate userId={userId} templateId={templateId} />;
  return <StartEmpty userId={userId} />;
}

function StartEmpty({ userId }: { userId: string }) {
  const { timezone } = useUserSettings();
  useEffect(() => {
    saveLiveWorkout(
      userId,
      startWorkout({ date: todayInTimezone(timezone, new Date()), now: Date.now() }),
    );
  }, [userId, timezone]);
  return <Skeleton className="mx-auto h-96 max-w-2xl" />;
}

function StartFromTemplate({ userId, templateId }: { userId: string; templateId: string }) {
  const { timezone } = useUserSettings();
  const today = todayInTimezone(timezone, new Date());
  const template = useTemplate(templateId);
  const last = useLastPerformances({
    exerciseIds: template.data?.exercises.map((item) => item.exercise.id) ?? [],
    onOrBefore: today,
    excludeSessionId: undefined,
  });
  // Not from a cache older than the last workout: that would start from the sets before it.
  const isReady =
    template.isSuccess &&
    !template.isFetching &&
    (template.data.exercises.length === 0 || (last.isSuccess && !last.isFetching));

  useEffect(() => {
    if (!isReady) return;
    saveLiveWorkout(
      userId,
      startWorkout({
        date: today,
        now: Date.now(),
        template: template.data,
        lastPerformances: last.data,
      }),
    );
  }, [isReady, userId, today, template.data, last.data]);

  if (template.isError) return <QueryError error={template.error} onRetry={template.refetch} />;
  if (last.isError) return <QueryError error={last.error} onRetry={last.refetch} />;
  return <Skeleton className="mx-auto h-96 max-w-2xl" />;
}
