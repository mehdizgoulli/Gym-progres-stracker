import { addDays } from '@gym/shared';
import type { SaveBodyMetricsInput } from '@gym/shared';

const START_WEIGHT_KG = 84;
const LOSS_PER_WEEK_KG = 0.25;
const START_WAIST_CM = 92;
const WAIST_LOSS_PER_WEEK_CM = 0.3;
const START_ARM_CM = 34;
const ARM_GAIN_PER_WEEK_CM = 0.06;
/** Water and food, as a fixed pattern so that the same input always gives the same data. */
const DAILY_SWING_KG = [0.4, -0.3, 0.1, -0.6, 0.7, 0, 0.5, -0.4, 0.2, -0.5, 0.3];
const SKIP_EVERY_DAYS = 5;

const round = (value: number, decimals: number) => Number(value.toFixed(decimals));

/** Body weight on most days and measurements once a week, ending today. */
export function generateDemoBodyMetrics(today: string, weeks: number): SaveBodyMetricsInput[] {
  const days = weeks * 7;
  return Array.from({ length: days }, (_, day) => day)
    .filter((day) => day % SKIP_EVERY_DAYS !== SKIP_EVERY_DAYS - 1)
    .map((day) => {
      const week = day / 7;
      const swing = DAILY_SWING_KG[day % DAILY_SWING_KG.length] ?? 0;
      const weight = START_WEIGHT_KG - LOSS_PER_WEEK_KG * week + swing;
      const metrics: SaveBodyMetricsInput['metrics'] = [
        { type: 'BODY_WEIGHT', value: round(weight, 1) },
      ];
      if (day % 7 === 0) {
        metrics.push(
          { type: 'WAIST', value: round(START_WAIST_CM - WAIST_LOSS_PER_WEEK_CM * week, 1) },
          { type: 'UPPER_ARM', value: round(START_ARM_CM + ARM_GAIN_PER_WEEK_CM * week, 1) },
        );
      }
      return { date: addDays(today, day - days + 1), metrics };
    });
}
