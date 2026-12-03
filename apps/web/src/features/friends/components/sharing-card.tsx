import { sharingCategorySchema } from '@gym/shared';
import { useId } from 'react';

import { FormError } from '@/components/form-field';
import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { errorMessage } from '@/lib/form-errors';

import { useSharing, useUpdateSharing } from '../hooks';
import { SHARING_LABELS } from '../labels';

export function SharingCard() {
  return (
    <section aria-label="What my friends see" className="surface space-y-4">
      <div className="space-y-1">
        <h2 className="heading-card">What my friends see</h2>
        <p className="text-sm text-muted-foreground">
          Applies to all your friends, at once. They can look, but never change anything.
        </p>
      </div>
      <SharingSwitches />
    </section>
  );
}

function SharingSwitches() {
  const idPrefix = useId();
  const query = useSharing();
  const update = useUpdateSharing();
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  return (
    <div className="space-y-4">
      {sharingCategorySchema.options.map((category) => {
        const { name, explanation } = SHARING_LABELS[category];
        const id = `${idPrefix}-${category}`;
        return (
          <div key={category} className="flex gap-4">
            <Switch
              id={id}
              aria-describedby={`${id}-explanation`}
              checked={query.data[category]}
              disabled={update.isPending}
              onChange={(event) => {
                update.mutate({ [category]: event.target.checked });
              }}
            />
            <div>
              <label htmlFor={id} className="font-semibold">
                {name}
              </label>
              <p id={`${id}-explanation`} className="text-sm text-muted-foreground">
                {explanation}
              </p>
            </div>
          </div>
        );
      })}
      <FormError message={update.isError ? errorMessage(update.error) : undefined} />
    </div>
  );
}
