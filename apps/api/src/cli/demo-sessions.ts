import { addDays, startOfIsoWeek } from '@gym/shared';

interface DemoSet {
  weightKg: number;
  reps: number;
  rpe: number | null;
  isWarmup: boolean;
}

export interface DemoSession {
  date: string;
  name: string;
  exercises: { name: string; sets: DemoSet[] }[];
}

interface DemoLift {
  name: string;
  startKg: number;
  /** Added per week. */
  stepKg: number;
  reps: number;
}

const lift = (name: string, startKg: number, stepKg: number, reps: number): DemoLift => ({
  name,
  startKg,
  stepKg,
  reps,
});

const PROGRAM: { name: string; weekday: number; lifts: DemoLift[] }[] = [
  {
    name: 'Push day',
    weekday: 0,
    lifts: [
      lift('Barbell bench press', 60, 1.25, 6),
      lift('Dumbbell shoulder press', 16, 0.5, 10),
      lift('Triceps pushdown', 25, 0.75, 12),
    ],
  },
  {
    name: 'Pull day',
    weekday: 2,
    lifts: [
      lift('Barbell row', 50, 1.25, 8),
      lift('Lat pulldown', 45, 1.25, 10),
      lift('Barbell curl', 25, 0.5, 10),
    ],
  },
  {
    name: 'Leg day',
    weekday: 4,
    lifts: [
      lift('Barbell back squat', 80, 2.5, 5),
      lift('Romanian deadlift', 70, 2, 8),
      lift('Standing calf raise', 60, 1.5, 12),
    ],
  },
];

const WORKING_SETS = 3;
const WARMUP_FACTOR = 0.5;
const PLATE_STEP_KG = 1.25;
/** Every sixth week is lighter, and one is skipped, so charts show more than a straight line. */
const DELOAD_EVERY_WEEKS = 6;
const DELOAD_FACTOR = 0.85;
const HOLIDAY_WEEK = 8;

/** A plausible training history that ends today. The same input always gives the same data. */
export function generateDemoSessions(today: string, weeks: number): DemoSession[] {
  const firstMonday = addDays(startOfIsoWeek(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, week) => week)
    .filter((week) => week !== HOLIDAY_WEEK)
    .flatMap((week) =>
      PROGRAM.map(({ name, weekday, lifts }) => ({
        date: addDays(firstMonday, week * 7 + weekday),
        name,
        exercises: lifts.map((item) => ({ name: item.name, sets: setsFor(item, week) })),
      })),
    )
    .filter((session) => session.date <= today);
}

function setsFor({ startKg, stepKg, reps }: DemoLift, week: number): DemoSet[] {
  const isDeload = week % DELOAD_EVERY_WEEKS === DELOAD_EVERY_WEEKS - 1;
  const weightKg = toPlates((startKg + stepKg * week) * (isDeload ? DELOAD_FACTOR : 1));
  const working = Array.from({ length: WORKING_SETS }, (_, index) => ({
    weightKg,
    // The last set is harder, and some weeks go better than others.
    reps: reps + (week % 3 === 1 ? 1 : 0) - (index === WORKING_SETS - 1 ? 1 : 0),
    rpe: isDeload ? 6 : 7.5 + index * 0.5,
    isWarmup: false,
  }));
  return [
    { weightKg: toPlates(weightKg * WARMUP_FACTOR), reps: 10, rpe: null, isWarmup: true },
    ...working,
  ];
}

function toPlates(weightKg: number): number {
  return Math.round(weightKg / PLATE_STEP_KG) * PLATE_STEP_KG;
}
