'use client';

import { sharingCategorySchema } from '@gym/shared';
import type { SharingCategory } from '@gym/shared';
import Link from 'next/link';
import { useState } from 'react';

import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dashboard } from '@/features/progress';
import { SessionList } from '@/features/sessions';
import { isMissing } from '@/lib/api/retry';

import { useFriend } from '../hooks';
import { SHARING_LABELS } from '../labels';

import { FriendBodyWeight, FriendMeasurements } from './friend-body';
import { FriendNutrition } from './friend-nutrition';

export function FriendProfile({ friendId }: { friendId: string }) {
  const query = useFriend(friendId);
  const [picked, setPicked] = useState<SharingCategory>();
  if (query.isPending) return <Skeleton className="h-96 w-full" />;
  if (query.isError) {
    if (!isMissing(query.error)) return <QueryError error={query.error} onRetry={query.refetch} />;
    return (
      <p>
        You are not friends with this person.{' '}
        <Link href="/friends" className="underline underline-offset-4">
          Back to friends
        </Link>
      </p>
    );
  }
  const { displayName, sharing } = query.data;
  const shared = sharingCategorySchema.options.filter((category) => sharing[category]);
  const current = picked !== undefined && sharing[picked] ? picked : shared[0];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/friends"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Back to friends
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight break-words">{displayName}</h1>
      </div>
      {current === undefined ? (
        <p className="text-sm text-muted-foreground">{displayName} shares nothing with you yet.</p>
      ) : (
        <>
          <div role="group" aria-label="Shared data" className="flex flex-wrap gap-2">
            {shared.map((category) => (
              <Button
                key={category}
                variant={category === current ? 'default' : 'outline'}
                aria-pressed={category === current}
                onClick={() => {
                  setPicked(category);
                }}
              >
                {SHARING_LABELS[category].name}
              </Button>
            ))}
          </div>
          <SharedData category={current} friendId={friendId} />
        </>
      )}
    </div>
  );
}

function SharedData({ category, friendId }: { category: SharingCategory; friendId: string }) {
  switch (category) {
    case 'workouts':
      return (
        <div className="space-y-10">
          <Dashboard friendId={friendId} />
          <section className="max-w-2xl space-y-4">
            <h2 className="text-lg font-semibold tracking-tight">Workouts</h2>
            <SessionList friendId={friendId} />
          </section>
        </div>
      );
    case 'bodyWeight':
      return <FriendBodyWeight friendId={friendId} />;
    case 'measurements':
      return <FriendMeasurements friendId={friendId} />;
    case 'nutrition':
      return <FriendNutrition friendId={friendId} />;
  }
}
