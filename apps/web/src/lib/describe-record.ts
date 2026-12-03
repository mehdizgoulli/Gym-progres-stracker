import type { PersonalRecord, UnitSystem } from '@gym/shared';

import { formatWeight } from './weight';

export function describeRecord(
  record: Pick<PersonalRecord, 'type' | 'reps' | 'value' | 'previousValue'>,
  units: UnitSystem,
): string {
  const decimals = record.type === 'MAX_WEIGHT_AT_REPS' ? 2 : 1;
  const value = formatWeight(record.value, units, decimals);
  const previous = `(was ${formatWeight(record.previousValue, units, decimals)})`;
  switch (record.type) {
    case 'MAX_WEIGHT_AT_REPS':
      return `Heaviest for ${record.reps} ${record.reps === 1 ? 'rep' : 'reps'}: ${value} ${previous}`;
    case 'BEST_E1RM':
      return `Best estimated 1RM: ${value} ${previous}`;
    case 'BEST_SESSION_VOLUME':
      return `Most volume in a workout: ${value} ${previous}`;
  }
}
