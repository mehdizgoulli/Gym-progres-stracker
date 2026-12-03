import type { Metadata } from 'next';
import Link from 'next/link';

import { ViewSession } from '@/features/sessions';

export const metadata: Metadata = { title: "A friend's workout" };

interface FriendSessionPageProps {
  params: Promise<{ friendId: string; sessionId: string }>;
}

export default async function FriendSessionPage({ params }: FriendSessionPageProps) {
  const { friendId, sessionId } = await params;
  return (
    <div className="space-y-4">
      <Link
        href={`/friends/${encodeURIComponent(friendId)}`}
        className="text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        Back to your friend
      </Link>
      <ViewSession id={sessionId} friendId={friendId} />
    </div>
  );
}
