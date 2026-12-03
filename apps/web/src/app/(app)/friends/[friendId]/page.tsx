import type { Metadata } from 'next';

import { FriendProfile } from '@/features/friends/components/friend-profile';

export const metadata: Metadata = { title: 'Friend' };

export default async function FriendProfilePage({
  params,
}: {
  params: Promise<{ friendId: string }>;
}) {
  const { friendId } = await params;
  return <FriendProfile key={friendId} friendId={friendId} />;
}
