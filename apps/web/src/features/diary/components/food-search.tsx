import type { Food } from '@gym/shared';
import { useState } from 'react';

import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebouncedValue } from '@/lib/use-debounced-value';

import { foodLabel, formatWhole } from '../format';
import { useFoodSearch, useRecentFoods } from '../hooks';

import { OpenFoodFactsResults } from './open-food-facts-results';

const DEFAULT_GRAMS = 100;
const OFF_MIN_LENGTH = 2;

interface FoodSearchProps {
  autoFocus: boolean;
  text: string;
  onTextChange: (text: string) => void;
  onPick: (food: Food, grams: number) => void;
  onCreate: () => void;
}

/** Typing searches our own foods. Open Food Facts is only asked on Enter or with the button. */
export function FoodSearch({ autoFocus, text, onTextChange, onPick, onCreate }: FoodSearchProps) {
  const [offTerm, setOffTerm] = useState<string | null>(null);
  const term = text.trim();
  const canAskOff = term.length >= OFF_MIN_LENGTH;

  return (
    <div className="space-y-4">
      <form
        method="post"
        role="search"
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (canAskOff) setOffTerm(term);
        }}
      >
        <Input
          autoFocus={autoFocus}
          type="search"
          aria-label="Search foods"
          placeholder="Search foods"
          maxLength={150}
          value={text}
          onChange={(event) => {
            onTextChange(event.target.value);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="outline" size="sm" disabled={!canAskOff}>
            Search Open Food Facts
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onCreate}>
            Create a food
          </Button>
        </div>
      </form>
      {term === '' ? <RecentFoods onPick={onPick} /> : <KnownFoods search={term} onPick={onPick} />}
      {offTerm !== null && offTerm === term && (
        <OpenFoodFactsResults
          search={offTerm}
          onPick={(food) => {
            onPick(food, DEFAULT_GRAMS);
          }}
        />
      )}
    </div>
  );
}

function RecentFoods({ onPick }: Pick<FoodSearchProps, 'onPick'>) {
  const query = useRecentFoods();
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;
  if (query.data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Search for a food, such as rice, egg or banana. The ones you use will be listed here.
      </p>
    );
  }
  return (
    <FoodList
      title="Recent"
      foods={query.data.map(({ food, lastGrams }) => ({ food, grams: lastGrams }))}
      onPick={onPick}
    />
  );
}

function KnownFoods({ search, onPick }: { search: string } & Pick<FoodSearchProps, 'onPick'>) {
  const query = useFoodSearch(useDebouncedValue(search));
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;
  if (query.data.items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No food with this name here yet. Search Open Food Facts, or create it yourself.
      </p>
    );
  }
  return (
    <FoodList
      title="Known foods"
      foods={query.data.items.map((food) => ({ food, grams: DEFAULT_GRAMS }))}
      onPick={onPick}
    />
  );
}

interface FoodListProps extends Pick<FoodSearchProps, 'onPick'> {
  title: string;
  foods: { food: Food; grams: number }[];
}

function FoodList({ title, foods, onPick }: FoodListProps) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <ul aria-label={title} className="max-h-80 divide-y overflow-y-auto rounded-md border">
        {foods.map(({ food, grams }) => (
          <li key={food.id}>
            <button
              type="button"
              className="flex w-full items-baseline justify-between gap-4 px-3 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent"
              onClick={() => {
                onPick(food, grams);
              }}
            >
              <span className="min-w-0 break-words">{foodLabel(food)}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatWhole(food.per100g.kcal)} kcal per 100 g
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
