import type { Metadata } from 'next';

import { FriendsPage } from '@/features/friends/components/friends-page';

export const metadata: Metadata = { title: 'Friends' };

export default function Page() {
  return (
    <div className="space-y-6">
      <h1 className="heading-page">Friends</h1>
      <FriendsPage />
    </div>
  );
}
