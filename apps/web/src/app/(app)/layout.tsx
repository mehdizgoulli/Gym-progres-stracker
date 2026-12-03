import Link from 'next/link';
import type { ReactNode } from 'react';

import { SessionGate } from '@/features/auth/components/session-gate';
import { UserMenu } from '@/features/auth/components/user-menu';
import { NotificationBell } from '@/features/notifications/components/notification-bell';

import { MainNav } from './main-nav';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SessionGate allow="authenticated">
      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-4 sm:px-6">
        <header className="flex items-center gap-3 py-4 md:gap-6">
          <Link
            href="/"
            className="rounded-sm font-display text-2xl font-extrabold tracking-tight whitespace-nowrap outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            Gym Tracker
          </Link>
          <MainNav />
          <div className="ml-auto flex items-center gap-2">
            <NotificationBell />
            <UserMenu />
          </div>
        </header>
        {/* The space at the bottom keeps the end of the page above the tab bar of phones. */}
        <main className="w-full flex-1 pt-4 pb-32 md:pb-12">{children}</main>
      </div>
    </SessionGate>
  );
}
