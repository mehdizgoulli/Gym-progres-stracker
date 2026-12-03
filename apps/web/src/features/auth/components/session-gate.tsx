'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { sessionManager } from '@/lib/auth/session';
import { useSession } from '@/lib/auth/use-session';

interface SessionGateProps {
  allow: 'authenticated' | 'anonymous';
  children: ReactNode;
}

/** Convenience only: the API is the security boundary. This just avoids showing useless pages. */
export function SessionGate({ allow, children }: SessionGateProps) {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') void sessionManager.refreshAccessToken();
    if (status === 'anonymous' && allow === 'authenticated') router.replace('/login');
    if (status === 'authenticated' && allow === 'anonymous') router.replace('/');
  }, [status, allow, router]);

  if (status === allow) return children;
  if (status === 'unavailable') return <ServiceUnavailable />;
  return (
    <div className="mx-auto w-full max-w-sm space-y-4 p-8" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-9 w-full" />
    </div>
  );
}

function ServiceUnavailable() {
  return (
    <div role="alert" className="mx-auto max-w-sm space-y-4 p-8 text-center">
      <p>The server cannot be reached right now.</p>
      <Button onClick={() => void sessionManager.refreshAccessToken()}>Try again</Button>
    </div>
  );
}
