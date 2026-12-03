import type { Friend, FriendsOverview, SharingCategory } from '@gym/shared';
import { sharingCategorySchema } from '@gym/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Avatar } from '@/components/avatar';
import { FormError } from '@/components/form-field';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { confirmAction } from '@/lib/confirm';
import { errorMessage } from '@/lib/form-errors';

import { acceptRequest, block, deleteRequest, unblock, unfriend } from '../api';
import { useFriendAction, useFriends } from '../hooks';
import { SHARING_LABELS } from '../labels';

export function Relationships() {
  const query = useFriends();
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;
  return <RelationshipLists overview={query.data} />;
}

function RelationshipLists({ overview }: { overview: FriendsOverview }) {
  const { friends, incoming, outgoing, blocked } = overview;
  return (
    <div className="min-w-0 space-y-6">
      {incoming.length > 0 && (
        <PeopleSection title="Requests for you">
          {incoming.map(({ id, userId, displayName, email }) => (
            <Person key={id} name={displayName} detail={email}>
              <ActionButton
                label="Accept"
                name={displayName}
                action={() => acceptRequest(id)}
                done={`You and ${displayName} are now friends`}
              />
              <ActionButton
                label="Decline"
                name={displayName}
                action={() => deleteRequest(id)}
                done="Request declined"
                isSecondary
              />
              <ActionButton
                label="Block"
                name={displayName}
                action={() => block(userId)}
                done={`${displayName} is blocked`}
                question={{
                  title: `Block ${displayName}?`,
                  description: 'They cannot ask you again until you unblock them.',
                }}
                isSecondary
              />
            </Person>
          ))}
        </PeopleSection>
      )}
      <PeopleSection title="My friends">
        {friends.length === 0 ? (
          <li className="py-2 text-sm text-muted-foreground">
            No friends yet. Send a request with the email address of someone who uses this app.
          </li>
        ) : (
          friends.map((friend) => <FriendItem key={friend.userId} friend={friend} />)
        )}
      </PeopleSection>
      {outgoing.length > 0 && (
        <PeopleSection title="Waiting for an answer">
          {outgoing.map(({ id, email }) => (
            <Person key={id} name={email}>
              <ActionButton
                label="Withdraw"
                name={email}
                action={() => deleteRequest(id)}
                done="Request withdrawn"
                isSecondary
              />
            </Person>
          ))}
        </PeopleSection>
      )}
      {blocked.length > 0 && (
        <PeopleSection title="Blocked">
          {blocked.map(({ id, userId, displayName, email }) => (
            <Person key={id} name={displayName} detail={email}>
              <ActionButton
                label="Unblock"
                name={displayName}
                action={() => unblock(userId)}
                done={`${displayName} is no longer blocked`}
                isSecondary
              />
            </Person>
          ))}
        </PeopleSection>
      )}
    </div>
  );
}

function FriendItem({ friend: { userId, displayName, sharing } }: { friend: Friend }) {
  const shared = sharingCategorySchema.options.filter(
    (category: SharingCategory) => sharing[category],
  );
  return (
    <Person
      name={displayName}
      href={`/friends/${userId}`}
      detail={
        shared.length === 0
          ? 'Shares nothing with you'
          : `Shares ${shared.map((category) => SHARING_LABELS[category].name.toLowerCase()).join(', ')}`
      }
    >
      <ActionButton
        label="Remove"
        name={displayName}
        action={() => unfriend(userId)}
        done={`${displayName} is no longer your friend`}
        question={{
          title: `Remove ${displayName}?`,
          description: 'You will no longer see each other’s data.',
        }}
        isSecondary
      />
      <ActionButton
        label="Block"
        name={displayName}
        action={() => block(userId)}
        done={`${displayName} is blocked`}
        question={{
          title: `Block ${displayName}?`,
          description: 'This ends the friendship, and they cannot ask you again.',
        }}
        isSecondary
      />
    </Person>
  );
}

function PeopleSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="surface space-y-2">
      <h2 className="heading-card">{title}</h2>
      <ul className="divide-y">{children}</ul>
    </section>
  );
}

interface PersonProps {
  name: string;
  /** Makes the name a link. */
  href?: string;
  detail?: string;
  children: ReactNode;
}

function Person({ name, href, detail, children }: PersonProps) {
  return (
    <li className="flex flex-wrap items-center gap-x-1 gap-y-2 py-3">
      <Avatar name={name} className="mr-2" />
      <div className="min-w-44 flex-1">
        <p className="font-semibold break-words">
          {href === undefined ? (
            name
          ) : (
            <Link href={href} className="underline-offset-4 hover:underline">
              {name}
            </Link>
          )}
        </p>
        {detail !== undefined && (
          <p className="text-sm break-words text-muted-foreground">{detail}</p>
        )}
      </div>
      <div className="flex flex-wrap gap-1">{children}</div>
    </li>
  );
}

interface ActionButtonProps {
  label: string;
  name: string;
  action: () => Promise<undefined>;
  /** Shown once it worked. */
  done: string;
  /** Asked before doing something that is hard to take back. */
  question?: { title: string; description: string };
  isSecondary?: boolean;
}

function ActionButton({
  label,
  name,
  action,
  done,
  question,
  isSecondary = false,
}: ActionButtonProps) {
  const mutation = useFriendAction(action, done);
  const start = async () => {
    const isConfirmed =
      question === undefined || (await confirmAction({ ...question, confirmLabel: label }));
    if (isConfirmed) mutation.mutate(undefined);
  };
  return (
    <>
      <Button
        size="sm"
        variant={isSecondary ? 'ghost' : 'default'}
        aria-label={`${label} ${name}`}
        isPending={mutation.isPending}
        onClick={() => void start()}
      >
        {label}
      </Button>
      <FormError message={mutation.isError ? errorMessage(mutation.error) : undefined} />
    </>
  );
}
