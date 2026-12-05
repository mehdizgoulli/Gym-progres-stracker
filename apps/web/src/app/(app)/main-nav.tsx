'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/utils';

import { NAV_ITEMS } from './nav-items';

const isCurrent = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

/** A tab bar at the bottom of phones, a pill in the header from `md` on. */
export function MainNav() {
  const pathname = usePathname();
  // Training needs the whole screen, and the rest timer sits where the tab bar would be.
  if (pathname.startsWith('/workouts/live')) return null;
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:static md:rounded-full md:border-0 md:p-1"
    >
      <ul className="flex justify-between md:gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const current = isCurrent(pathname, href);
          return (
            <li key={href} className="flex-1 md:flex-none">
              <Link
                href={href}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'group flex flex-col items-center gap-0.5 rounded-lg py-1 text-xs font-semibold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring md:rounded-full md:px-4 md:py-2.5 md:text-sm',
                  current
                    ? 'md:bg-primary md:text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground md:text-foreground md:hover:bg-accent',
                )}
              >
                <span
                  className={cn(
                    'grid h-8 w-14 place-items-center rounded-full transition-colors md:hidden',
                    current && 'bg-primary text-primary-foreground',
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
