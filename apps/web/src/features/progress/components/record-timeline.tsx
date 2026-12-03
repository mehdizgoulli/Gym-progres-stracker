import Link from 'next/link';

import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { describeRecord } from '@/lib/describe-record';
import { formatDate } from '@/lib/format-date';
import { sessionHref } from '@/lib/session-href';

import { useRecords } from '../hooks';

export function RecordTimeline({ friendId }: { friendId: string | undefined }) {
  return (
    <section aria-label="Personal records" className="space-y-4 rounded-md border bg-card p-4">
      <h2 className="text-lg font-semibold tracking-tight">Personal records</h2>
      <RecordItems friendId={friendId} />
    </section>
  );
}

function RecordItems({ friendId }: { friendId: string | undefined }) {
  const { units } = useUserSettings();
  const query = useRecords(friendId);
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const records = query.data.pages.flatMap((page) => page.items);
  if (records.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No records yet. The first time you do an exercise sets the mark; beat it to get one.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <ol className="max-h-96 divide-y overflow-y-auto">
        {records.map((record) => (
          <li key={record.id}>
            <Link
              href={sessionHref(record.sessionId, friendId)}
              className="block py-2 text-sm outline-none hover:bg-accent focus-visible:bg-accent"
            >
              <span className="flex flex-wrap justify-between gap-x-4">
                <span className="font-medium break-words">{record.exerciseName}</span>
                <span className="text-muted-foreground">{formatDate(record.date)}</span>
              </span>
              <span className="text-muted-foreground">{describeRecord(record, units)}</span>
            </Link>
          </li>
        ))}
      </ol>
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
