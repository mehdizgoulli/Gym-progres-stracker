import type { Friend, FriendsOverview, SharingCategory } from '@gym/shared';
import { sharingCategorySchema } from '@gym/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { FormError } from '@/components/form-field';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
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
              <ActionButton label="Accept" name={displayName} action={() => acceptRequest(id)} />
              <ActionButton
                label="Decline"
                name={displayName}
                action={() => deleteRequest(id)}
                isSecondary
              />
              <ActionButton
                label="Block"
                name={displayName}
                action={() => block(userId)}
                question={`Block ${displayName}? They cannot ask you again until you unblock them.`}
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
      name={
        <Link href={`/friends/${userId}`} className="hover:underline">
          {displayName}
        </Link>
      }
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
        question={`Remove ${displayName} from your friends? You will no longer see each other's data.`}
        isSecondary
      />
      <ActionButton
        label="Block"
        name={displayName}
        action={() => block(userId)}
        question={`Block ${displayName}? This ends the friendship, and they cannot ask you again.`}
        isSecondary
      />
    </Person>
  );
}

function PeopleSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="space-y-2 rounded-md border bg-card p-4">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <ul className="divide-y">{children}</ul>
    </section>
  );
}

interface PersonProps {
  name: ReactNode;
  detail?: string;
  children: ReactNode;
}

function Person({ name, detail, children }: PersonProps) {
  return (
    <li className="flex flex-wrap items-center gap-2 py-2">
      <div className="min-w-40 flex-1">
        <p className="text-sm font-medium break-words">{name}</p>
        {detail !== undefined && (
          <p className="text-sm break-words text-muted-foreground">{detail}</p>
        )}
      </div>
      {children}
    </li>
  );
}

interface ActionButtonProps {
  label: string;
  name: string;
  action: () => Promise<undefined>;
  /** Asked before doing something that is hard to take back. */
  question?: string;
  isSecondary?: boolean;
}

function ActionButton({ label, name, action, question, isSecondary = false }: ActionButtonProps) {
  const mutation = useFriendAction(action);
  return (
    <>
      <Button
        size="sm"
        variant={isSecondary ? 'ghost' : 'default'}
        aria-label={`${label} ${name}`}
        disabled={mutation.isPending}
        onClick={() => {
          if (question === undefined || window.confirm(question)) mutation.mutate(undefined);
        }}
      >
        {label}
      </Button>
      <FormError message={mutation.isError ? errorMessage(mutation.error) : undefined} />
    </>
  );
}
