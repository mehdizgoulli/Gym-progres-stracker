'use client';

import { AddFriendForm } from './add-friend-form';
import { Relationships } from './relationships';
import { SharingCard } from './sharing-card';

export function FriendsPage() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
      <Relationships />
      <div className="space-y-6">
        <AddFriendForm />
        <SharingCard />
      </div>
    </div>
  );
}
