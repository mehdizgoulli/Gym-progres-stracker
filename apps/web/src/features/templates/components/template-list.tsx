'use client';

import type { WorkoutTemplateSummary } from '@gym/shared';
import Link from 'next/link';

import { FormError } from '@/components/form-field';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { confirmAction } from '@/lib/confirm';
import { errorMessage } from '@/lib/form-errors';

import { useDeleteTemplate, useTemplates } from '../hooks';

export function TemplateList() {
  const query = useTemplates();
  if (query.isPending) return <Skeleton className="h-24 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const templates = query.data.pages.flatMap((page) => page.items);
  if (templates.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No templates yet. Create one for each workout you repeat, such as “Push day”.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <ul aria-label="Templates" className="divide-y overflow-hidden rounded-xl bg-card">
        {templates.map((template) => (
          <TemplateItem key={template.id} template={template} />
        ))}
      </ul>
      {query.hasNextPage && (
        <Button
          variant="ghost"
          size="sm"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Show more
        </Button>
      )}
    </div>
  );
}

function TemplateItem({ template }: { template: WorkoutTemplateSummary }) {
  const remove = useDeleteTemplate();
  const { id, name, exerciseCount } = template;
  const askToDelete = async () => {
    const isConfirmed = await confirmAction({
      title: `Delete “${name}”?`,
      description: 'Workouts you logged with this template stay.',
      confirmLabel: 'Delete',
    });
    if (isConfirmed) remove.mutate(id);
  };

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
      <Link
        href={`/workouts/templates/${id}`}
        className="min-w-0 flex-1 font-medium break-words hover:underline"
      >
        {name}
      </Link>
      <span className="text-sm text-muted-foreground">
        {exerciseCount} {exerciseCount === 1 ? 'exercise' : 'exercises'}
      </span>
      <Button variant="outline" size="sm" asChild>
        <Link href={`/workouts/sessions/new?template=${id}`} aria-label={`Log ${name} afterwards`}>
          Log
        </Link>
      </Button>
      <Button size="sm" asChild>
        <Link href={`/workouts/live?template=${id}`} aria-label={`Start ${name}`}>
          Start
        </Link>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Delete ${name}`}
        disabled={remove.isPending}
        onClick={() => void askToDelete()}
      >
        Delete
      </Button>
      <FormError message={remove.isError ? errorMessage(remove.error) : undefined} />
    </li>
  );
}
