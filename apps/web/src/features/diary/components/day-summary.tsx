import type { MacroName, NutrientTotals } from '@gym/shared';
import { MACRO_NAMES } from '@gym/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { ProgressRing } from '@/components/charts/progress-ring';
import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { useNutritionGoal } from '@/features/nutrition';

import { formatWhole } from '../format';
import { MACRO_LABELS } from '../labels';

/** Our own day, with the targets that were in force. */
export function OwnDaySummary({ date, totals }: { date: string; totals: NutrientTotals }) {
  const query = useNutritionGoal(date);
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;
  return (
    <DaySummary totals={totals} targets={query.data.goal}>
      {!query.data.goal && (
        <p className="text-sm">
          There are no targets for this day.{' '}
          <Link href="/nutrition/targets" className="underline underline-offset-4">
            Calculate my targets
          </Link>
        </p>
      )}
    </DaySummary>
  );
}

interface DaySummaryProps {
  totals: NutrientTotals;
  targets: ({ calories: number } & Record<MacroName, number>) | null;
  children?: ReactNode;
}

export function DaySummary({ totals, targets, children }: DaySummaryProps) {
  const isIncomplete = (name: MacroName) => totals.incomplete.includes(name);

  return (
    <section aria-label="Day total" className="space-y-4 rounded-md border bg-card p-4">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Total name="Calories" unit="kcal" value={totals.kcal} target={targets?.calories} />
        {MACRO_NAMES.map((name) => (
          <Total
            key={name}
            name={MACRO_LABELS[name]}
            unit="g"
            value={totals[name]}
            target={targets?.[name]}
            isIncomplete={isIncomplete(name)}
          />
        ))}
      </dl>
      {totals.incomplete.length > 0 && (
        <p className="text-sm text-muted-foreground">
          * Some foods do not say how much they contain, so the real total is higher.
        </p>
      )}
      {children}
    </section>
  );
}

interface TotalProps {
  name: string;
  unit: string;
  value: number;
  target: number | undefined;
  isIncomplete?: boolean;
}

function Total({ name, unit, value, target, isIncomplete = false }: TotalProps) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <dt className="text-sm text-muted-foreground">{name}</dt>
      <dd className="space-y-2">
        <span className="relative mx-auto flex size-24 items-center justify-center">
          {target !== undefined && (
            <span className="absolute inset-0">
              <ProgressRing share={target === 0 ? 1 : value / target} />
            </span>
          )}
          <span className="text-lg font-semibold">
            {formatWhole(value)}
            {isIncomplete && '*'}
          </span>
        </span>
        <span className="block text-sm text-muted-foreground">
          {target === undefined ? unit : `of ${formatWhole(target)} ${unit}`}
        </span>
        {target !== undefined && (
          <span className="block text-sm">{describeRest(target - value, unit)}</span>
        )}
      </dd>
    </div>
  );
}

function describeRest(rest: number, unit: string): string {
  const amount = `${formatWhole(Math.abs(rest))} ${unit}`;
  if (Math.round(rest) === 0) return 'Reached';
  return rest > 0 ? `${amount} left` : `${amount} over`;
}
