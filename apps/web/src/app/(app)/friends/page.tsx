import type { Metadata } from 'next';

import { FriendsPage } from '@/features/friends/components/friends-page';

export const metadata: Metadata = { title: 'Friends' };

export default function Page() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Friends</h1>
      <FriendsPage />
    </div>
  );
}
