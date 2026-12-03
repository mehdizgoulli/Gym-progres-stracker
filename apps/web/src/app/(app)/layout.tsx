import Link from 'next/link';
import type { ReactNode } from 'react';

import { SessionGate } from '@/features/auth/components/session-gate';
import { UserMenu } from '@/features/auth/components/user-menu';

import { NAV_ITEMS } from './nav-items';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SessionGate allow="authenticated">
      <div className="flex min-h-dvh flex-col">
        <header className="border-b">
          <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
            <Link href="/" className="font-semibold tracking-tight">
              Gym Tracker
            </Link>
            <nav
              aria-label="Main"
              className="order-last w-full overflow-x-auto sm:order-none sm:w-auto"
            >
              <ul className="flex gap-4 text-sm text-muted-foreground">
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="rounded-sm hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <UserMenu />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      </div>
    </SessionGate>
  );
}
