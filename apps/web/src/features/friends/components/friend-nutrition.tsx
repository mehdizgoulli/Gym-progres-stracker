import { mealTypeSchema, nutrientsForPortion, todayInTimezone } from '@gym/shared';
import { useState } from 'react';

import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DateNavigation,
  DaySummary,
  MEAL_LABELS,
  describeNutrients,
  foodLabel,
  useDay,
} from '@/features/diary';
import { useUserSettings } from '@/lib/auth/use-user-settings';

import { useFriendTargets } from '../hooks';

export function FriendNutrition({ friendId }: { friendId: string }) {
  const { timezone } = useUserSettings();
  const today = todayInTimezone(timezone, new Date());
  const [date, setDate] = useState(today);

  return (
    <div className="max-w-2xl space-y-6">
      <DateNavigation date={date} today={today} onChange={setDate} />
      <FriendDay friendId={friendId} date={date} />
    </div>
  );
}

function FriendDay({ friendId, date }: { friendId: string; date: string }) {
  const day = useDay(date, friendId);
  const targets = useFriendTargets(friendId, date);
  if (day.isPending || targets.isPending) return <Skeleton className="h-96 w-full" />;
  if (day.isError) return <QueryError error={day.error} onRetry={day.refetch} />;
  if (targets.isError) return <QueryError error={targets.error} onRetry={targets.refetch} />;
  const { entries, totals } = day.data;
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing logged on this day.</p>;
  }

  return (
    <div className="space-y-6">
      <DaySummary totals={totals} targets={targets.data.targets} />
      {mealTypeSchema.options.map((meal) => {
        const eaten = entries.filter((entry) => entry.mealType === meal);
        if (eaten.length === 0) return null;
        return (
          <section
            key={meal}
            aria-label={MEAL_LABELS[meal]}
            className="space-y-2 rounded-md border bg-card p-4"
          >
            <h2 className="text-lg font-semibold tracking-tight">{MEAL_LABELS[meal]}</h2>
            <ul className="divide-y text-sm">
              {eaten.map(({ id, food, grams }) => (
                <li key={id} className="py-2">
                  <p className="font-medium break-words">
                    {foodLabel(food)}, {grams} g
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {describeNutrients(nutrientsForPortion(food.per100g, grams))}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
