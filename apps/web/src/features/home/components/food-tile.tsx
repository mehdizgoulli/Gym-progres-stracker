import { MACRO_NAMES } from '@gym/shared';
import Link from 'next/link';

import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { MACRO_LABELS, formatWhole, useDay } from '@/features/diary';
import { useNutritionGoal } from '@/features/nutrition';
import { cn } from '@/lib/utils';

export function FoodTile({ today, className }: { today: string; className: string }) {
  return (
    <section
      aria-label="Today’s food"
      className={cn('surface tile-lemon flex flex-col gap-5', className)}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="heading-card">Today’s food</h2>
        <Button size="sm" variant="outline" asChild>
          <Link href="/nutrition">Add food</Link>
        </Button>
      </div>
      <FoodContent today={today} />
    </section>
  );
}

function FoodContent({ today }: { today: string }) {
  const day = useDay(today);
  const goal = useNutritionGoal(today);
  if (day.isPending || goal.isPending) return <Skeleton className="h-36" />;
  if (day.isError) return <QueryError error={day.error} onRetry={day.refetch} />;
  if (goal.isError) return <QueryError error={goal.error} onRetry={goal.refetch} />;

  const { totals } = day.data;
  const targets = goal.data.goal;
  if (!targets) {
    return (
      <div className="space-y-2">
        <BigNumber value={totals.kcal} label="kcal eaten" />
        <Link href="/nutrition/targets" className="font-semibold underline underline-offset-4">
          Calculate my targets
        </Link>
      </div>
    );
  }
  const left = targets.calories - totals.kcal;

  return (
    <div className="grid items-end gap-6 sm:grid-cols-[auto_1fr] sm:gap-10">
      <BigNumber
        value={Math.abs(left)}
        label={`kcal ${left < 0 ? 'over' : 'left of'} ${formatWhole(targets.calories)}`}
      />
      <dl className="space-y-3">
        {MACRO_NAMES.map((name) => (
          <div key={name}>
            <div className="flex justify-between gap-4">
              <dt className="font-semibold">{MACRO_LABELS[name]}</dt>
              <dd>
                {formatWhole(totals[name])} of {formatWhole(targets[name])} g
              </dd>
            </div>
            <div aria-hidden="true" className="mt-1 h-3 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-chart-1"
                style={{
                  width: `${Math.min(totals[name] / Math.max(targets[name], 1), 1) * 100}%`,
                }}
              />
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}

function BigNumber({ value, label }: { value: number; label: string }) {
  return (
    <p>
      <span className="block font-display text-7xl leading-none font-extrabold tracking-[-0.04em]">
        {formatWhole(value)}
      </span>
      <span className="font-semibold">{label}</span>
    </p>
  );
}
