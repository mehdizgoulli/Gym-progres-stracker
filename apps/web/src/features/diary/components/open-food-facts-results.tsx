import type { Food } from '@gym/shared';

import { FormError } from '@/components/form-field';
import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api/api-error';
import { errorMessage } from '@/lib/form-errors';

import { foodLabel } from '../format';
import { useImportFood, useOpenFoodFacts } from '../hooks';

interface OpenFoodFactsResultsProps {
  search: string;
  onPick: (food: Food) => void;
}

export function OpenFoodFactsResults({ search, onPick }: OpenFoodFactsResultsProps) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">From Open Food Facts</h3>
      <Results search={search} onPick={onPick} />
      <p className="text-xs text-muted-foreground">
        Data from{' '}
        <a
          href="https://world.openfoodfacts.org"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4"
        >
          Open Food Facts
        </a>{' '}
        (ODbL), entered by volunteers. Compare it with the label.
      </p>
    </div>
  );
}

function Results({ search, onPick }: OpenFoodFactsResultsProps) {
  const query = useOpenFoodFacts(search);
  const importFood = useImportFood();
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;
  if (query.data.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing found there either.</p>;
  }

  return (
    <>
      <FormError message={importFood.isError ? describeImportError(importFood.error) : undefined} />
      <ul
        aria-label="Open Food Facts results"
        aria-busy={importFood.isPending}
        className="max-h-80 divide-y overflow-y-auto rounded-md border"
      >
        {query.data.map((product) => (
          <li key={product.code}>
            <button
              type="button"
              disabled={importFood.isPending}
              className="w-full px-3 py-2 text-left text-sm break-words outline-none hover:bg-accent focus-visible:bg-accent disabled:opacity-50"
              onClick={() => {
                importFood.mutate(product.code, { onSuccess: onPick });
              }}
            >
              {foodLabel(product)}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Products without usable values are reported as an invalid `code`, which is no field here. */
function describeImportError(error: unknown): string {
  const reason = error instanceof ApiError ? error.problem.errors?.[0]?.message : undefined;
  return reason ?? errorMessage(error);
}
