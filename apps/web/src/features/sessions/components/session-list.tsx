'use client';

import Link from 'next/link';

import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { formatDate } from '@/lib/format-date';
import { sessionHref } from '@/lib/session-href';
import { formatWeight } from '@/lib/weight';

import { useSessions } from '../hooks';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** Without a friend id, our own. */
export function SessionList({ friendId }: { friendId?: string }) {
  const { units } = useUserSettings();
  const query = useSessions(friendId);
  if (query.isPending) return <Skeleton className="h-24 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const sessions = query.data.pages.flatMap((page) => page.items);
  if (sessions.length === 0) {
    return <p className="text-sm text-muted-foreground">No workouts logged yet.</p>;
  }

  return (
    <div className="space-y-2">
      <ul aria-label="Workout history" className="divide-y overflow-hidden rounded-xl bg-card">
        {sessions.map((session) => (
          <li key={session.id}>
            <Link
              href={sessionHref(session.id, friendId)}
              className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 outline-none hover:bg-accent focus-visible:bg-accent"
            >
              <span className="min-w-0 flex-1 font-medium break-words">{session.name}</span>
              {session.recordCount > 0 && (
                <span className="rounded-full bg-lemon px-2.5 py-0.5 text-xs font-bold text-ink">
                  {plural(session.recordCount, 'record')}
                </span>
              )}
              <span className="w-full text-sm text-muted-foreground">
                {formatDate(session.date)} · {plural(session.exerciseCount, 'exercise')} ·{' '}
                {plural(session.setCount, 'set')} ·{' '}
                <span className="whitespace-nowrap">
                  {formatWeight(session.volumeKg, units, 0)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {query.hasNextPage && (
        <Button
          variant="ghost"
          size="sm"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Show more
        </Button>
      )}
    </div>
  );
}
