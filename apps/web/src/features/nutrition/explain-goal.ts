import { ACTIVITY_FACTORS, GOAL_ADJUSTMENTS } from '@gym/shared';
import type { NutritionGoal, UnitSystem } from '@gym/shared';

import { formatWeight } from '@/lib/weight';

import { GOAL_LABELS } from './labels';

export function formatKcal(kcal: number): string {
  return `${new Intl.NumberFormat('en').format(kcal)} kcal`;
}

/** The calculation in words, one step per line, from the numbers stored with the goal. */
export function explainGoal(goal: NutritionGoal, units: UnitSystem): string[] {
  const adjustment = GOAL_ADJUSTMENTS[goal.goal];
  const percent = Math.round(Math.abs(adjustment) * 100);
  // Recomputed only when the target differs from it; rounding could otherwise show two numbers.
  const wanted = goal.isRaisedToBmr ? Math.round(goal.tdeeKcal * (1 + adjustment)) : goal.calories;
  const steps = [
    `At rest, your body uses about ${formatKcal(goal.bmrKcal)} a day. This follows from your sex, ` +
      `age, height and weight (${formatWeight(goal.weightKg, units, 1)}).`,
    `With your activity that becomes ${formatKcal(goal.tdeeKcal)} ` +
      `(× ${ACTIVITY_FACTORS[goal.activityLevel]}).`,
    adjustment === 0
      ? 'To keep your weight, you eat as much as you use.'
      : `For “${GOAL_LABELS[goal.goal]}” we ${adjustment > 0 ? 'add' : 'take off'} ${percent}%: ` +
        `${formatKcal(wanted)}.`,
  ];
  if (goal.isRaisedToBmr) {
    steps.push(
      `That is less than your body uses at rest, which is not healthy for long, so your target ` +
        `was raised to ${formatKcal(goal.calories)}.`,
    );
  }
  steps.push(
    'Protein and fat are set first, mostly by your weight. Carbohydrates fill up the rest.',
  );
  return steps;
}
