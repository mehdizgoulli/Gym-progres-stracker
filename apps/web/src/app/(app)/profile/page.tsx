import type { Metadata } from 'next';

import {
  ChangePasswordForm,
  LogoutEverywhereButton,
} from '@/features/auth/components/security-settings';
import { CurrentUserProfile } from '@/features/profile/components/current-user-profile';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  return (
    <div className="max-w-md space-y-10">
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <CurrentUserProfile />
      </section>
      <section className="space-y-4 border-t pt-8">
        <h2 className="text-lg font-semibold tracking-tight">Security</h2>
        <ChangePasswordForm />
        <LogoutEverywhereButton />
      </section>
    </div>
  );
}
