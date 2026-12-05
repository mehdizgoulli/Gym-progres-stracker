'use client';

import * as Menu from '@radix-ui/react-dropdown-menu';
import { useMutation } from '@tanstack/react-query';
import { Check, LogOut, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

import { Avatar } from '@/components/avatar';
import { clearLiveWorkouts } from '@/features/live';
import { sessionManager } from '@/lib/auth/session';
import { useSession } from '@/lib/auth/use-session';
import { applyTheme, parseTheme, themeSchema } from '@/lib/theme';
import type { Theme } from '@/lib/theme';

const THEME_LABELS: Record<Theme, string> = {
  system: 'Same as my device',
  light: 'Light',
  dark: 'Dark',
};

const ITEM =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 text-sm font-semibold outline-none data-highlighted:bg-accent';

export function UserMenu() {
  const session = useSession();
  const [theme, setTheme] = useState<Theme>('system');
  const logout = useMutation({
    mutationFn: () => sessionManager.logout(),
    onSuccess: clearLiveWorkouts,
    onError: () => toast.error('Could not log out, try again'),
  });
  if (session.status !== 'authenticated') return null;
  const { displayName } = session.user;

  return (
    <Menu.Root
      modal={false}
      onOpenChange={(isOpen) => {
        // The server chose the attribute from the cookie, so the page itself knows best.
        if (isOpen) setTheme(parseTheme(document.documentElement.dataset.theme));
      }}
    >
      <Menu.Trigger
        aria-label={`Account of ${displayName}`}
        className="rounded-full outline-none transition-transform duration-200 ease-spring hover:scale-105 active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Avatar name={displayName} className="size-12" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={10}
          className="z-50 w-64 animate-pop-in rounded-xl bg-card p-2 text-foreground shadow-2xl ring-1 ring-border"
        >
          <Menu.Label className="px-3 pt-2 pb-1 font-display text-lg font-bold break-words">
            {displayName}
          </Menu.Label>
          <Menu.Item asChild>
            <Link href="/profile" className={ITEM}>
              <UserRound aria-hidden="true" className="size-4.5" />
              Profile
            </Link>
          </Menu.Item>
          <Menu.Separator className="my-2 h-px bg-border" />
          <Menu.Label className="px-3 py-1 text-sm text-muted-foreground">Colours</Menu.Label>
          <Menu.RadioGroup
            value={theme}
            onValueChange={(value) => {
              const next = parseTheme(value);
              setTheme(next);
              applyTheme(next);
            }}
          >
            {themeSchema.options.map((option) => (
              <Menu.RadioItem
                key={option}
                value={option}
                className={ITEM}
                // Stays open, so the choices can be compared.
                onSelect={(event) => {
                  event.preventDefault();
                }}
              >
                <span className="size-4.5">
                  <Menu.ItemIndicator>
                    <Check aria-hidden="true" className="size-4.5" />
                  </Menu.ItemIndicator>
                </span>
                {THEME_LABELS[option]}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
          <Menu.Separator className="my-2 h-px bg-border" />
          <Menu.Item
            className={ITEM}
            disabled={logout.isPending}
            onSelect={() => {
              logout.mutate();
            }}
          >
            <LogOut aria-hidden="true" className="size-4.5" />
            Log out
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
