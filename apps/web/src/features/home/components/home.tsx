'use client';

import { todayInTimezone } from '@gym/shared';

import { Dashboard } from '@/features/progress';
import { useSession } from '@/lib/auth/use-session';
import { useUserSettings } from '@/lib/auth/use-user-settings';

import { FoodTile } from './food-tile';
import { RankingTile } from './ranking-tile';
import { WeightTile } from './weight-tile';
import { WorkoutTile } from './workout-tile';

/** What to do today first, then how it is going. */
export function Home() {
  const session = useSession();
  const { timezone } = useUserSettings();
  const today = todayInTimezone(timezone, new Date());
  const name = session.status === 'authenticated' ? session.user.displayName : '';

  return (
    <div className="space-y-10">
      <div className="space-y-5">
        <h1 className="heading-page break-words">Hi, {name}</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12">
          <WorkoutTile today={today} className="md:col-span-2 lg:col-span-8" />
          <RankingTile className="lg:col-span-4" />
          <FoodTile today={today} className="lg:col-span-8" />
          <WeightTile today={today} className="md:col-span-2 lg:col-span-4" />
        </div>
      </div>
      <section aria-labelledby="progress-heading" className="space-y-5">
        <h2 id="progress-heading" className="font-display text-3xl font-extrabold tracking-tight">
          Your progress
        </h2>
        <Dashboard />
      </section>
    </div>
  );
}
