'use client';

import Link from 'next/link';

import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { isMissing } from '@/lib/api/retry';

import { useTemplate } from '../hooks';

import { TemplateEditor } from './template-editor';

export function EditTemplate({ id }: { id: string }) {
  const query = useTemplate(id);
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isSuccess) return <TemplateEditor key={id} template={query.data} />;
  if (isMissing(query.error)) {
    return (
      <p>
        This template does not exist.{' '}
        <Link href="/workouts" className="underline underline-offset-4">
          Back to workouts
        </Link>
      </p>
    );
  }
  return <QueryError error={query.error} onRetry={query.refetch} />;
}
