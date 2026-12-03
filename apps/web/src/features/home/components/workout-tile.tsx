import type { NextWorkout, WorkoutSessionSummary } from '@gym/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Disc } from '@/components/discs';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useLastPerformances, useSessions } from '@/features/sessions';
import { useNextWorkout } from '@/features/templates';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { describeDaysAgo } from '@/lib/days-ago';
import { sessionHref } from '@/lib/session-href';
import { cn } from '@/lib/utils';
import { formatWeight } from '@/lib/weight';

import { bestSet } from '../best-set';

export function WorkoutTile({ today, className }: { today: string; className: string }) {
  return (
    <section
      aria-label="Today’s workout"
      className={cn(
        'surface tile-tomato relative flex min-h-72 flex-col justify-between gap-6 overflow-hidden',
        className,
      )}
    >
      <Disc color="onTomato" className="absolute top-4 -right-44 size-80 sm:-right-16 sm:size-96" />
      <WorkoutContent today={today} />
    </section>
  );
}

function WorkoutContent({ today }: { today: string }) {
  const sessions = useSessions();
  const nextWorkout = useNextWorkout();
  if (sessions.isPending || nextWorkout.isPending) return <Skeleton className="relative h-56" />;
  if (sessions.isError) return <QueryError error={sessions.error} onRetry={sessions.refetch} />;
  if (nextWorkout.isError) {
    return <QueryError error={nextWorkout.error} onRetry={nextWorkout.refetch} />;
  }

  const latest = sessions.data.pages[0]?.items[0];
  if (latest?.date === today) return <DoneToday session={latest} />;
  const { next } = nextWorkout.data;
  return next ? <NextTemplate next={next} today={today} /> : <NoTemplate />;
}

function DoneToday({ session }: { session: WorkoutSessionSummary }) {
  const { units } = useUserSettings();
  const { id, name, setCount, volumeKg, recordCount } = session;
  return (
    <>
      <Headline
        kicker="Done for today"
        title={name}
        detail={`${setCount} ${setCount === 1 ? 'set' : 'sets'}, ${formatWeight(volumeKg, units, 0)}${
          recordCount === 0
            ? ''
            : `, ${recordCount} new ${recordCount === 1 ? 'record' : 'records'}`
        }`}
      />
      <Actions>
        <Button size="lg" asChild>
          <Link href={sessionHref(id, undefined)}>See the workout</Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/workouts/sessions/new">Log another</Link>
        </Button>
      </Actions>
    </>
  );
}

interface NextTemplateProps {
  next: NonNullable<NextWorkout['next']>;
  today: string;
}

function NextTemplate({ next: { template, lastDoneOn }, today }: NextTemplateProps) {
  const { units } = useUserSettings();
  const first = template.exercises[0]?.exercise;
  const last = useLastPerformances({
    exerciseIds: first ? [first.id] : [],
    onOrBefore: today,
    excludeSessionId: undefined,
  });
  const toBeat = bestSet(last.data?.[0]?.sets ?? []);

  return (
    <>
      <Headline
        kicker={
          lastDoneOn === null
            ? 'Up next, for the first time'
            : `Up next, last done ${describeDaysAgo(lastDoneOn, today)}`
        }
        title={template.name}
        detail={
          first && toBeat
            ? `Beat ${
                toBeat.weightKg === 0
                  ? `${toBeat.reps} reps`
                  : `${formatWeight(toBeat.weightKg, units)} × ${toBeat.reps}`
              } on ${first.name}`
            : undefined
        }
      />
      <Actions>
        <Button size="lg" asChild>
          <Link href={`/workouts/sessions/new?template=${template.id}`}>Log this workout</Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/workouts">Choose another</Link>
        </Button>
      </Actions>
    </>
  );
}

function NoTemplate() {
  return (
    <>
      <Headline
        kicker="Today’s workout"
        title="Ready when you are"
        detail="Save the workouts you repeat as templates, and the next one is suggested here."
      />
      <Actions>
        <Button size="lg" asChild>
          <Link href="/workouts/sessions/new">Log a workout</Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/workouts/templates/new">Create a template</Link>
        </Button>
      </Actions>
    </>
  );
}

interface HeadlineProps {
  kicker: string;
  title: string;
  detail: string | undefined;
}

function Headline({ kicker, title, detail }: HeadlineProps) {
  return (
    <div className="relative max-w-[75%] space-y-2">
      <p className="font-semibold">{kicker}</p>
      <h2 className="font-display text-[clamp(2.75rem,6.5vw,5.5rem)] leading-[0.92] font-extrabold tracking-[-0.04em] break-words">
        {title}
      </h2>
      {detail !== undefined && <p className="pt-1 text-lg font-medium">{detail}</p>}
    </div>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="relative flex flex-wrap gap-2">{children}</div>;
}
