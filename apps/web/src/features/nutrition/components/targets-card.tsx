import { KCAL_PER_GRAM } from '@gym/shared';
import type { NutritionGoal, UnitSystem } from '@gym/shared';

import { formatDate } from '@/lib/format-date';

import { explainGoal, formatKcal } from '../explain-goal';

export function TargetsCard({ goal, units }: { goal: NutritionGoal; units: UnitSystem }) {
  const macros = [
    { name: 'Protein', grams: goal.proteinG, kcalPerGram: KCAL_PER_GRAM.protein },
    { name: 'Carbs', grams: goal.carbsG, kcalPerGram: KCAL_PER_GRAM.carbs },
    { name: 'Fat', grams: goal.fatG, kcalPerGram: KCAL_PER_GRAM.fat },
  ];

  return (
    <section aria-label="Daily targets" className="surface tile-lemon space-y-6">
      <div className="space-y-1">
        <h2 className="heading-card">Daily targets</h2>
        <p className="text-sm text-muted-foreground">Since {formatDate(goal.validFrom)}</p>
      </div>
      <p className="font-display text-6xl leading-none font-extrabold tracking-tight">
        {formatKcal(goal.calories)}
      </p>
      <dl className="grid grid-cols-3 gap-4">
        {macros.map(({ name, grams, kcalPerGram }) => (
          <div key={name} className="min-w-0">
            <dt className="text-sm break-words text-muted-foreground">{name}</dt>
            <dd>
              <span className="font-display text-2xl font-bold">{grams} g</span>
              <span className="block text-sm text-muted-foreground">
                {Math.round(((grams * kcalPerGram) / goal.calories) * 100)}% of calories
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="space-y-2 border-t pt-4 text-sm">
        <h3 className="font-medium">How this is calculated</h3>
        <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
          {explainGoal(goal, units).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="text-muted-foreground">
          This is an estimate, not medical advice. If your weight does not move as planned after two
          or three weeks, choose another goal or activity.
        </p>
      </div>
    </section>
  );
}
