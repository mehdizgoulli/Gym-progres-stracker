'use client';

import { bodyMetricTypeSchema, todayInTimezone } from '@gym/shared';
import type { BodyMetricType } from '@gym/shared';
import { useState } from 'react';

import { PeriodSelect } from '@/components/charts/period-select';
import { Select } from '@/components/ui/select';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { DEFAULT_PERIOD_WEEKS, rangeOfWeeks } from '@/lib/period';

import { BODY_METRIC_LABELS } from '../metrics';

import { BodyEntryForm } from './body-entry-form';
import { MetricHistory } from './metric-history';
import { TrendCard } from './trend-card';

export function BodyOverview() {
  const { timezone } = useUserSettings();
  const [weeks, setWeeks] = useState<number>(DEFAULT_PERIOD_WEEKS);
  const [type, setType] = useState<BodyMetricType>('BODY_WEIGHT');

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
      <BodyEntryForm />
      <div className="min-w-0 space-y-6">
        <div className="flex flex-wrap gap-2">
          <PeriodSelect weeks={weeks} onChange={setWeeks} />
          <Select
            aria-label="Measurement"
            className="w-40"
            value={type}
            onChange={(event) => {
              setType(bodyMetricTypeSchema.parse(event.target.value));
            }}
          >
            {bodyMetricTypeSchema.options.map((option) => (
              <option key={option} value={option}>
                {BODY_METRIC_LABELS[option]}
              </option>
            ))}
          </Select>
        </div>
        <TrendCard type={type} range={rangeOfWeeks(weeks, todayInTimezone(timezone, new Date()))} />
        <MetricHistory type={type} />
      </div>
    </div>
  );
}
