import type { SharingCategory } from '@gym/shared';

export const SHARING_LABELS: Record<SharingCategory, { name: string; explanation: string }> = {
  workouts: {
    name: 'Workouts',
    explanation: 'Every workout with its sets, your strength charts and records. Never your notes.',
  },
  bodyWeight: { name: 'Body weight', explanation: 'Your weight curve.' },
  measurements: {
    name: 'Measurements',
    explanation: 'Waist, arms, chest and so on, without body weight.',
  },
  nutrition: {
    name: 'Nutrition',
    explanation: 'What you eat each day, and your calorie and macro targets.',
  },
};
