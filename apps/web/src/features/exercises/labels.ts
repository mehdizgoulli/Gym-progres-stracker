import type { LoadType, MuscleGroup } from '@gym/shared';

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  CHEST: 'Chest',
  BACK: 'Back',
  SHOULDERS: 'Shoulders',
  BICEPS: 'Biceps',
  TRICEPS: 'Triceps',
  FOREARMS: 'Forearms',
  CORE: 'Core',
  QUADS: 'Quads',
  HAMSTRINGS: 'Hamstrings',
  GLUTES: 'Glutes',
  CALVES: 'Calves',
};

export const LOAD_TYPE_LABELS: Record<LoadType, string> = {
  EXTERNAL: 'Weights or machine',
  BODYWEIGHT: 'Bodyweight',
};
