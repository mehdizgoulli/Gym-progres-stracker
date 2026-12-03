'use client';

import { useSession } from '@/lib/auth/use-session';

import { ProfileForm } from './profile-form';

export function CurrentUserProfile() {
  const session = useSession();
  if (session.status !== 'authenticated') return null;
  return <ProfileForm key={session.user.id} user={session.user} />;
}
