import type { Metadata } from 'next';

import {
  ChangePasswordForm,
  LogoutEverywhereButton,
} from '@/features/auth/components/security-settings';
import { CurrentUserProfile } from '@/features/profile/components/current-user-profile';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <h1 className="heading-page">Profile</h1>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section aria-label="About you" className="surface space-y-4">
          <h2 className="heading-card">About you</h2>
          <CurrentUserProfile />
        </section>
        <section aria-label="Security" className="surface space-y-6">
          <h2 className="heading-card">Security</h2>
          <ChangePasswordForm />
          <div className="border-t pt-6">
            <LogoutEverywhereButton />
          </div>
        </section>
      </div>
    </div>
  );
}
