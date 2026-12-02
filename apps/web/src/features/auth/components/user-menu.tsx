'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { sessionManager } from '@/lib/auth/session';
import { useSession } from '@/lib/auth/use-session';

export function UserMenu() {
  const session = useSession();
  const logout = useMutation({ mutationFn: () => sessionManager.logout() });
  if (session.status !== 'authenticated') return null;

  return (
    <div className="ml-auto flex items-center gap-2 text-sm">
      {logout.isError && (
        <span role="alert" className="text-destructive">
          Could not log out, try again
        </span>
      )}
      <Button variant="ghost" size="sm" asChild>
        <Link href="/profile" aria-label={`Profile of ${session.user.displayName}`}>
          <span className="max-w-32 truncate">{session.user.displayName}</span>
        </Link>
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={logout.isPending}
        onClick={() => {
          logout.mutate();
        }}
      >
        Log out
      </Button>
    </div>
  );
}
