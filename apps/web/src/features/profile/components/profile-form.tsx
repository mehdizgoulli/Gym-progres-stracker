'use client';

import { updateProfileSchema } from '@gym/shared';
import type { UserProfile } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { sessionManager } from '@/lib/auth/session';
import { applyApiError } from '@/lib/form-errors';
import { lengthToText, textToLength } from '@/lib/length';

import { updateProfile } from '../api';

const FIELDS = ['displayName', 'sex', 'birthDate', 'heightCm', 'timezone', 'unitSystem'] as const;

const emptyToNull = (value: unknown) => (value === '' ? null : value);

export function ProfileForm({ user }: { user: UserProfile }) {
  const form = useForm({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      displayName: user.displayName,
      sex: user.sex,
      birthDate: user.birthDate,
      heightCm: user.heightCm,
      timezone: user.timezone,
      unitSystem: user.unitSystem,
    },
  });
  const { errors, isSubmitting, isDirty } = form.formState;
  const [saved, setSaved] = useState(false);
  const units = useWatch({ control: form.control, name: 'unitSystem' }) ?? user.unitSystem;
  const timezones = useMemo(
    () => [...new Set(['UTC', user.timezone, ...Intl.supportedValuesOf('timeZone')])].sort(),
    [user.timezone],
  );

  const submit = form.handleSubmit(async (input) => {
    setSaved(false);
    try {
      const updated = await updateProfile(input);
      sessionManager.updateUser(updated);
      form.reset(updateProfileSchema.parse(updated));
      setSaved(true);
    } catch (error) {
      applyApiError(error, FIELDS, form.setError);
    }
  });

  return (
    <form method="post" noValidate className="space-y-4" onSubmit={(event) => void submit(event)}>
      <FormField label="Display name" error={errors.displayName?.message}>
        {(control) => (
          <Input autoComplete="nickname" {...control} {...form.register('displayName')} />
        )}
      </FormField>
      <FormField
        label="Sex"
        error={errors.sex?.message}
        hint="Used only to calculate your calorie needs."
      >
        {(control) => (
          <Select {...control} {...form.register('sex', { setValueAs: emptyToNull })}>
            <option value="">Not specified</option>
            <option value="FEMALE">Female</option>
            <option value="MALE">Male</option>
          </Select>
        )}
      </FormField>
      <FormField label="Birth date" error={errors.birthDate?.message}>
        {(control) => (
          <Input
            type="date"
            autoComplete="bday"
            {...control}
            {...form.register('birthDate', { setValueAs: emptyToNull })}
          />
        )}
      </FormField>
      <FormField label="Units" error={errors.unitSystem?.message}>
        {(control) => (
          <Select {...control} {...form.register('unitSystem')}>
            <option value="METRIC">Metric (kg, cm)</option>
            <option value="IMPERIAL">Imperial (lb, in)</option>
          </Select>
        )}
      </FormField>
      <FormField
        label={units === 'METRIC' ? 'Height (cm)' : 'Height (in)'}
        error={errors.heightCm && 'Enter a height between 100 and 250 cm (39.4 to 98.4 in)'}
      >
        {(control) => (
          <Controller
            control={form.control}
            name="heightCm"
            render={({ field }) => (
              <NumberInput
                // The form holds centimetres, so switching units only changes the text shown.
                key={units}
                value={field.value ?? null}
                toText={(value) => lengthToText(value, units)}
                fromText={(text) => textToLength(text, units)}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
                {...control}
              />
            )}
          />
        )}
      </FormField>
      <FormField label="Timezone" error={errors.timezone?.message}>
        {(control) => (
          <Select {...control} {...form.register('timezone')}>
            {timezones.map((timezone) => (
              <option key={timezone} value={timezone}>
                {timezone}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormError message={errors.root?.message} />
      {saved && !isDirty && <p role="status">Profile saved</p>}
      <Button type="submit" disabled={isSubmitting}>
        Save profile
      </Button>
    </form>
  );
}
