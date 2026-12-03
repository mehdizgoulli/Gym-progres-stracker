import { bodyMetricTypeSchema, todayInTimezone } from '@gym/shared';
import type { BodyMetric } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { applyApiError } from '@/lib/form-errors';
import { formatDate } from '@/lib/format-date';

import { bodyFormSchema, emptyMetricFields, toBodyInput } from '../body-form';
import { useLatestMetrics, useSaveMetrics } from '../hooks';
import { BODY_METRIC_LABELS, metricFormat } from '../metrics';

const MEASUREMENTS = bodyMetricTypeSchema.exclude(['BODY_WEIGHT']).options;

export function BodyEntryForm() {
  const { units, timezone } = useUserSettings();
  const today = todayInTimezone(timezone, new Date());
  const latest = useLatestMetrics();
  const save = useSaveMetrics();
  const [savedDate, setSavedDate] = useState<string>();
  // Number inputs keep their own text, so clearing them after a save takes new ones.
  const [saveCount, setSaveCount] = useState(0);
  const form = useForm({
    resolver: zodResolver(bodyFormSchema),
    defaultValues: { date: today, values: emptyMetricFields() },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (fields) => {
    setSavedDate(undefined);
    try {
      await save.mutateAsync(toBodyInput(fields));
      form.reset({ date: today, values: emptyMetricFields() });
      setSaveCount((count) => count + 1);
      setSavedDate(fields.date);
    } catch (error) {
      applyApiError(error, ['date'], form.setError);
    }
  });

  const renderField = (type: BodyMetric['type']) => {
    const format = metricFormat(type, units);
    const previous = latest.data?.find((metric) => metric.type === type);
    return (
      <FormField
        key={type}
        label={`${BODY_METRIC_LABELS[type]} (${format.unit})`}
        error={errors.values?.[type]?.message}
      >
        {(control) => (
          <Controller
            control={form.control}
            name={`values.${type}`}
            render={({ field }) => (
              <NumberInput
                key={`${units}-${saveCount}`}
                ref={field.ref}
                placeholder={previous && format.toText(previous.value)}
                value={field.value}
                toText={format.toText}
                fromText={format.fromText}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
                {...control}
              />
            )}
          />
        )}
      </FormField>
    );
  };

  return (
    <form
      method="post"
      noValidate
      aria-label="Log measurements"
      className="space-y-4 rounded-md border bg-card p-4"
      onSubmit={(event) => void submit(event)}
    >
      <h2 className="text-lg font-semibold tracking-tight">Log measurements</h2>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Date" error={errors.date?.message}>
          {(control) => <Input type="date" max={today} {...control} {...form.register('date')} />}
        </FormField>
        {renderField('BODY_WEIGHT')}
      </div>
      <details className="space-y-4" open={MEASUREMENTS.some((type) => errors.values?.[type])}>
        <summary className="cursor-pointer text-sm font-medium">Body measurements</summary>
        <div className="mt-4 grid grid-cols-2 gap-4">{MEASUREMENTS.map(renderField)}</div>
      </details>
      <p className="text-xs text-muted-foreground">
        Fill in only what you measured. Saving a day again corrects it.
      </p>
      <FormError message={errors.values?.root?.message ?? errors.root?.message} />
      {savedDate !== undefined && (
        <p role="status" className="text-sm">
          Saved for {formatDate(savedDate)}
        </p>
      )}
      <Button type="submit" disabled={isSubmitting}>
        Save
      </Button>
    </form>
  );
}
