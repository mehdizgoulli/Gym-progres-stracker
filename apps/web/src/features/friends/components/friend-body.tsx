import { measurementTypeSchema, todayInTimezone } from '@gym/shared';
import type { MeasurementType } from '@gym/shared';
import { useState } from 'react';

import { PeriodSelect } from '@/components/charts/period-select';
import { Select } from '@/components/ui/select';
import { BODY_METRIC_LABELS, TrendCard } from '@/features/body';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { DEFAULT_PERIOD_WEEKS, rangeOfWeeks } from '@/lib/period';

function usePeriod() {
  const { timezone } = useUserSettings();
  const [weeks, setWeeks] = useState<number>(DEFAULT_PERIOD_WEEKS);
  return { weeks, setWeeks, range: rangeOfWeeks(weeks, todayInTimezone(timezone, new Date())) };
}

export function FriendBodyWeight({ friendId }: { friendId: string }) {
  const { weeks, setWeeks, range } = usePeriod();
  return (
    <div className="max-w-2xl space-y-6">
      <PeriodSelect weeks={weeks} onChange={setWeeks} />
      <TrendCard type="BODY_WEIGHT" range={range} friendId={friendId} />
    </div>
  );
}

export function FriendMeasurements({ friendId }: { friendId: string }) {
  const { weeks, setWeeks, range } = usePeriod();
  const [type, setType] = useState<MeasurementType>('WAIST');
  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex flex-wrap gap-2">
        <PeriodSelect weeks={weeks} onChange={setWeeks} />
        <Select
          aria-label="Measurement"
          className="w-40"
          value={type}
          onChange={(event) => {
            setType(measurementTypeSchema.parse(event.target.value));
          }}
        >
          {measurementTypeSchema.options.map((option) => (
            <option key={option} value={option}>
              {BODY_METRIC_LABELS[option]}
            </option>
          ))}
        </Select>
      </div>
      <TrendCard type={type} range={range} friendId={friendId} />
    </div>
  );
}
