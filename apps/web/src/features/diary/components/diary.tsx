'use client';

import { addDays, mealTypeSchema, todayInTimezone } from '@gym/shared';
import type { MealType } from '@gym/shared';
import { useRef, useState } from 'react';

import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserSettings } from '@/lib/auth/use-user-settings';

import { useDay } from '../hooks';

import { AddFoodPanel } from './add-food-panel';
import { DaySummary } from './day-summary';
import { MealSection } from './meal-section';

export function Diary() {
  const { timezone } = useUserSettings();
  const today = todayInTimezone(timezone, new Date());
  const [date, setDate] = useState(today);
  const [mealType, setMealType] = useState<MealType>('BREAKFAST');
  // Choosing "Add food" again starts a fresh search, with the cursor in it.
  const [panelKey, setPanelKey] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  const startAdding = (meal: MealType) => {
    setMealType(meal);
    setPanelKey((key) => key + 1);
    panelRef.current?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <div className="space-y-6">
      <DateNavigation date={date} today={today} onChange={setDate} />
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <DayView date={date} onAddFood={startAdding} />
        <div ref={panelRef} className="min-w-0">
          <AddFoodPanel
            key={panelKey}
            autoFocus={panelKey > 0}
            date={date}
            mealType={mealType}
            onMealTypeChange={setMealType}
          />
        </div>
      </div>
    </div>
  );
}

interface DateNavigationProps {
  date: string;
  today: string;
  onChange: (date: string) => void;
}

function DateNavigation({ date, today, onChange }: DateNavigationProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        aria-label="Previous day"
        onClick={() => {
          onChange(addDays(date, -1));
        }}
      >
        <span aria-hidden="true">‹</span>
      </Button>
      <Input
        type="date"
        aria-label="Day"
        className="w-40"
        max={today}
        value={date}
        onChange={(event) => {
          // Empty while a date is being typed.
          if (event.target.value !== '') onChange(event.target.value);
        }}
      />
      <Button
        variant="outline"
        size="icon"
        aria-label="Next day"
        disabled={date >= today}
        onClick={() => {
          onChange(addDays(date, 1));
        }}
      >
        <span aria-hidden="true">›</span>
      </Button>
      {date !== today && (
        <Button
          variant="ghost"
          onClick={() => {
            onChange(today);
          }}
        >
          Today
        </Button>
      )}
    </div>
  );
}

function DayView({ date, onAddFood }: { date: string; onAddFood: (meal: MealType) => void }) {
  const query = useDay(date);
  if (query.isPending) return <Skeleton className="h-96 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;
  const { entries, totals } = query.data;

  return (
    <div className="min-w-0 space-y-6">
      <DaySummary date={date} totals={totals} />
      {mealTypeSchema.options.map((meal) => (
        <MealSection
          key={meal}
          mealType={meal}
          entries={entries.filter((entry) => entry.mealType === meal)}
          onAddFood={() => {
            onAddFood(meal);
          }}
        />
      ))}
    </div>
  );
}
