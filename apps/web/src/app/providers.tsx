'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { ConfirmHost } from '@/components/confirm-host';
import { Toaster } from '@/components/ui/toaster';
import { useSession } from '@/lib/auth/use-session';

const STALE_TIME_MS = 30_000;

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: STALE_TIME_MS, retry: 1 } },
      }),
  );
  const session = useSession();
  const userId = session.status === 'authenticated' ? session.user.id : null;

  // Cached data belongs to one user: drop it when they log out or someone else logs in.
  useEffect(() => {
    if (userId === null) return;
    return () => {
      queryClient.clear();
    };
  }, [userId, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ConfirmHost />
      <Toaster />
    </QueryClientProvider>
  );
}
