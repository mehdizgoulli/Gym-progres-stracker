'use client';

import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { useSession } from '@/lib/auth/use-session';

import { useNutritionGoal } from '../hooks';

import { GoalForm } from './goal-form';
import { TargetsCard } from './targets-card';

export function NutritionOverview() {
  const session = useSession();
  const query = useNutritionGoal();
  if (session.status !== 'authenticated' || query.isPending) {
    return <Skeleton className="h-96 w-full" />;
  }
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;
  const { goal, missing } = query.data;
  const { user } = session;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="space-y-6">
        {missing.length > 0 && <MissingNotice isMinor={missing.includes('ADULT_AGE')} />}
        {goal && <TargetsCard goal={goal} units={user.unitSystem} />}
      </div>
      <GoalForm key={user.id} user={user} missing={missing} />
    </div>
  );
}

function MissingNotice({ isMinor }: { isMinor: boolean }) {
  return (
    <p className="rounded-xl border-2 border-dashed p-6 text-sm">
      {isMinor
        ? 'Targets can only be calculated for adults: the formula is not valid below 18 years. Please ask a doctor or dietitian instead.'
        : 'Fill in the form to get your daily calories, protein, carbohydrates and fat. They follow your body weight from then on.'}
    </p>
  );
}
