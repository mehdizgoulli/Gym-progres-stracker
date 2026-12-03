'use client';

import { addDays, todayInTimezone } from '@gym/shared';
import type { FriendsOverview } from '@gym/shared';
import * as Popover from '@radix-ui/react-popover';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Avatar } from '@/components/avatar';
import { FormError } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { useAcceptRequest, useDeclineRequest, useFriends } from '@/features/friends';
import { useRecords } from '@/features/progress';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { describeRecord } from '@/lib/describe-record';
import { errorMessage } from '@/lib/form-errors';
import { formatDate } from '@/lib/format-date';
import { sessionHref } from '@/lib/session-href';

const REFRESH_MS = 60_000;
const RECORD_DAYS = 7;
const RECORDS_MAX = 5;

/** Friend requests wait for an answer, so only they are counted. Recent records are just good news. */
export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const requests = useFriends(REFRESH_MS).data?.incoming ?? [];
  const count = requests.length;

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger
        aria-label={count === 0 ? 'Notifications' : `Notifications, ${count} new`}
        className="relative grid size-12 place-items-center rounded-full bg-card outline-none transition duration-200 ease-spring hover:scale-105 active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Bell aria-hidden="true" className="size-5.5" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 grid h-5.5 min-w-5.5 place-items-center rounded-full bg-tomato px-1.5 text-xs font-bold text-ink ring-3 ring-background"
          >
            {count}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={10}
          collisionPadding={16}
          aria-label="Notifications"
          className="z-50 max-h-[70dvh] w-92 max-w-[calc(100vw-2rem)] animate-pop-in space-y-4 overflow-y-auto rounded-xl bg-card p-5 text-foreground shadow-2xl ring-1 ring-border outline-none"
        >
          <h2 className="heading-card">Notifications</h2>
          <ul className="space-y-4 empty:hidden">
            {requests.map((request) => (
              <RequestItem key={request.id} request={request} />
            ))}
          </ul>
          <RecentRecords
            hasRequests={count > 0}
            onNavigate={() => {
              setIsOpen(false);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function RequestItem({ request }: { request: FriendsOverview['incoming'][number] }) {
  const { id, displayName, email } = request;
  const accept = useAcceptRequest(displayName);
  const decline = useDeclineRequest();
  const isPending = accept.isPending || decline.isPending;
  const failure = accept.error ?? decline.error;

  return (
    <li className="flex gap-3">
      <Avatar name={displayName} />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm break-words">
          <strong>{displayName}</strong> wants to be your friend
          <span className="block text-muted-foreground">{email}</span>
        </p>
        <div className="flex gap-2">
          <Button
            size="sm"
            aria-label={`Accept ${displayName}`}
            isPending={accept.isPending}
            disabled={isPending}
            onClick={() => {
              accept.mutate(id);
            }}
          >
            Accept
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Decline ${displayName}`}
            disabled={isPending}
            onClick={() => {
              decline.mutate(id);
            }}
          >
            Decline
          </Button>
        </div>
        <FormError message={failure ? errorMessage(failure) : undefined} />
      </div>
    </li>
  );
}

interface RecentRecordsProps {
  hasRequests: boolean;
  onNavigate: () => void;
}

function RecentRecords({ hasRequests, onNavigate }: RecentRecordsProps) {
  const { units, timezone } = useUserSettings();
  const query = useRecords();
  const since = addDays(todayInTimezone(timezone, new Date()), -RECORD_DAYS);
  const records = (query.data?.pages[0]?.items ?? [])
    .filter((record) => record.date >= since)
    .slice(0, RECORDS_MAX);

  if (records.length === 0) {
    if (hasRequests || query.isPending) return null;
    return (
      <p className="text-sm text-muted-foreground">
        All quiet. Friend requests and new records show up here.
      </p>
    );
  }
  return (
    <section aria-label="New records" className="space-y-1">
      <h3 className="text-sm text-muted-foreground">Your records this week</h3>
      <ul className="-mx-2">
        {records.map((record) => (
          <li key={record.id}>
            <Link
              href={sessionHref(record.sessionId, undefined)}
              className="block rounded-md p-2 text-sm outline-none hover:bg-accent focus-visible:bg-accent"
              onClick={onNavigate}
            >
              <strong className="block break-words">{record.exerciseName}</strong>
              {describeRecord(record, units)}
              <span className="block text-muted-foreground">{formatDate(record.date)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
