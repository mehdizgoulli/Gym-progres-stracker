'use client';

import { Skeleton } from '@/components/ui/skeleton';

import { useReadiness } from '../hooks/use-readiness';

export function ApiStatus() {
  const { data, isPending, isError } = useReadiness();

  if (isPending) return <Skeleton className="h-5 w-32" />;

  const healthy = !isError && data.status === 'ok';
  return (
    <p className="flex items-center gap-2 text-sm" role="status">
      <span
        aria-hidden="true"
        className={
          healthy ? 'size-2 rounded-full bg-success' : 'size-2 rounded-full bg-destructive'
        }
      />
      API: {healthy ? 'online' : 'unavailable'}
    </p>
  );
}
