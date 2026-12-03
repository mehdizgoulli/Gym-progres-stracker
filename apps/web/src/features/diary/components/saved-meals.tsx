import { nutrientsForPortion, sumNutrients } from '@gym/shared';
import type { MealType } from '@gym/shared';

import { FormError } from '@/components/form-field';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { confirmAction } from '@/lib/confirm';
import { errorMessage } from '@/lib/form-errors';

import { formatWhole } from '../format';
import { useApplyMeal, useDeleteMeal, useMeals } from '../hooks';
import { MEAL_LABELS } from '../labels';

export function SavedMeals({ date, mealType }: { date: string; mealType: MealType }) {
  const query = useMeals();
  const apply = useApplyMeal();
  const remove = useDeleteMeal();
  const askToDelete = async (id: string, name: string) => {
    const isConfirmed = await confirmAction({
      title: `Delete “${name}”?`,
      description: 'What you logged with this meal stays in your diary.',
      confirmLabel: 'Delete',
    });
    if (isConfirmed) remove.mutate(id);
  };
  if (query.isPending) return <Skeleton className="h-24 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const meals = query.data.pages.flatMap((page) => page.items);
  if (meals.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Log a meal you eat often, then choose “Save as a meal” to add it with one click next time.
      </p>
    );
  }
  const target = MEAL_LABELS[mealType].toLowerCase();
  const failure = apply.error ?? remove.error;

  return (
    <div className="space-y-2">
      <FormError message={failure ? errorMessage(failure) : undefined} />
      <ul aria-label="Saved meals" className="divide-y rounded-md border">
        {meals.map(({ id, name, items }) => {
          const { kcal } = sumNutrients(
            items.map(({ food, grams }) => nutrientsForPortion(food.per100g, grams)),
          );
          return (
            <li key={id} className="flex items-center gap-2 px-3 py-2 text-sm">
              <span className="min-w-0 flex-1 break-words">
                {name}
                <span className="block text-xs text-muted-foreground">
                  {items.length} {items.length === 1 ? 'food' : 'foods'} · {formatWhole(kcal)} kcal
                </span>
              </span>
              <Button
                variant="outline"
                size="sm"
                aria-label={`Add ${name} to ${target}`}
                disabled={apply.isPending}
                onClick={() => {
                  apply.mutate({ id, date, mealType });
                }}
              >
                Add
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete saved meal ${name}`}
                disabled={remove.isPending}
                onClick={() => void askToDelete(id, name)}
              >
                Delete
              </Button>
            </li>
          );
        })}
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
