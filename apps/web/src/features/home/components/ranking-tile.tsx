import Link from 'next/link';

import { Avatar } from '@/components/avatar';
import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { useRanking } from '@/features/friends';
import { cn } from '@/lib/utils';

const SHOWN_MAX = 5;

export function RankingTile({ className }: { className: string }) {
  return (
    <section aria-label="You and your friends" className={cn('surface space-y-4', className)}>
      <div>
        <h2 className="heading-card">You and your friends</h2>
        <p className="text-sm text-muted-foreground">Workouts this week</p>
      </div>
      <Ranking />
    </section>
  );
}

function Ranking() {
  const query = useRanking();
  if (query.isPending) return <Skeleton className="h-40" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const { entries } = query.data;
  const top = entries.slice(0, SHOWN_MAX);
  const me = entries.find((entry) => entry.isMe);
  // Our own place is always visible, even far down.
  const shown = me && !top.includes(me) ? [...top.slice(0, -1), me] : top;

  return (
    <>
      <ol className="space-y-3">
        {shown.map(({ userId, displayName, workoutCount, isMe }) => (
          <li key={userId} className="flex items-center gap-3">
            <Avatar name={displayName} />
            <span className="min-w-0 flex-1 font-semibold break-words">
              {isMe ? (
                'You'
              ) : (
                <Link href={`/friends/${userId}`} className="underline-offset-4 hover:underline">
                  {displayName}
                </Link>
              )}
            </span>
            <span className="font-display text-2xl font-extrabold">
              {workoutCount}
              <span className="sr-only"> {workoutCount === 1 ? 'workout' : 'workouts'}</span>
            </span>
          </li>
        ))}
      </ol>
      {entries.length === 1 && (
        <p className="text-sm text-muted-foreground">
          Friends who share their workouts appear here.{' '}
          <Link
            href="/friends"
            className="font-semibold text-foreground underline underline-offset-4"
          >
            Add a friend
          </Link>
        </p>
      )}
    </>
  );
}
