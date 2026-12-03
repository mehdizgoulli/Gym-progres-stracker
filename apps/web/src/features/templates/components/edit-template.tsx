'use client';

import Link from 'next/link';

import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api/api-error';

import { useTemplate } from '../hooks';

import { TemplateEditor } from './template-editor';

export function EditTemplate({ id }: { id: string }) {
  const query = useTemplate(id);
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isSuccess) return <TemplateEditor key={id} template={query.data} />;
  // 400 means the id in the URL is not even a valid id.
  if (query.error instanceof ApiError && [400, 404].includes(query.error.status)) {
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
