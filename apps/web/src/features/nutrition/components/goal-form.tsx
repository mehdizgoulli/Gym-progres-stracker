import { activityLevelSchema, nutritionGoalTypeSchema, todayInTimezone } from '@gym/shared';
import type { NutritionRequirement, UserProfile } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useSaveMetrics } from '@/features/body';
import { useUpdateProfile } from '@/features/profile';
import { applyApiError } from '@/lib/form-errors';
import { lengthToText, lengthUnit, textToLength } from '@/lib/length';
import { textToWeight, weightToText, weightUnit } from '@/lib/weight';

import { goalFieldsFrom, goalFormSchema } from '../goal-form';
import { ACTIVITY_LABELS, GOAL_LABELS } from '../labels';

const PROFILE_FIELDS = ['sex', 'birthDate', 'heightCm', 'activityLevel', 'goal'] as const;
const PERSONAL_REQUIREMENTS: NutritionRequirement[] = ['SEX', 'BIRTH_DATE', 'HEIGHT', 'ADULT_AGE'];

const emptyToNull = (value: unknown) => (value === '' ? null : value);

interface GoalFormProps {
  user: UserProfile;
  missing: NutritionRequirement[];
}

/** Asks for the goal and activity, and for whatever else the calculation still needs. */
export function GoalForm({ user, missing }: GoalFormProps) {
  const units = user.unitSystem;
  const needsWeight = missing.includes('BODY_WEIGHT');
  const needsPersonal = missing.some((item) => PERSONAL_REQUIREMENTS.includes(item));
  const saveMetrics = useSaveMetrics();
  const updateProfile = useUpdateProfile();
  const [saved, setSaved] = useState(false);
  const form = useForm({
    resolver: zodResolver(goalFormSchema(needsWeight)),
    defaultValues: goalFieldsFrom(user),
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  const submit = form.handleSubmit(async ({ weightKg, ...profile }) => {
    setSaved(false);
    try {
      if (needsWeight && weightKg !== null) {
        await saveMetrics.mutateAsync({
          date: todayInTimezone(user.timezone, new Date()),
          metrics: [{ type: 'BODY_WEIGHT', value: weightKg }],
        });
      }
      form.reset(goalFieldsFrom(await updateProfile.mutateAsync(profile)));
      setSaved(true);
    } catch (error) {
      applyApiError(error, PROFILE_FIELDS, form.setError);
    }
  });

  return (
    <form
      method="post"
      noValidate
      aria-label="Your goal"
      className="space-y-4 rounded-md border bg-card p-4"
      onSubmit={(event) => void submit(event)}
    >
      <h2 className="text-lg font-semibold tracking-tight">Your goal</h2>
      <FormField label="Goal" error={errors.goal?.message}>
        {(control) => (
          <Select {...control} {...form.register('goal', { setValueAs: emptyToNull })}>
            <option value="">Choose…</option>
            {nutritionGoalTypeSchema.options.map((goal) => (
              <option key={goal} value={goal}>
                {GOAL_LABELS[goal]}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField
        label="Activity"
        error={errors.activityLevel?.message}
        hint="Your whole week, training included. If in doubt, choose the lower one."
      >
        {(control) => (
          <Select {...control} {...form.register('activityLevel', { setValueAs: emptyToNull })}>
            <option value="">Choose…</option>
            {activityLevelSchema.options.map((level) => (
              <option key={level} value={level}>
                {ACTIVITY_LABELS[level]}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      {needsPersonal && (
        <>
          <FormField label="Sex" error={errors.sex?.message}>
            {(control) => (
              <Select {...control} {...form.register('sex', { setValueAs: emptyToNull })}>
                <option value="">Choose…</option>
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
          <FormField label={`Height (${lengthUnit(units)})`} error={errors.heightCm?.message}>
            {(control) => (
              <Controller
                control={form.control}
                name="heightCm"
                render={({ field }) => (
                  <NumberInput
                    ref={field.ref}
                    value={field.value}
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
        </>
      )}
      {needsWeight && (
        <FormField
          label={`Body weight today (${weightUnit(units)})`}
          error={errors.weightKg?.message}
        >
          {(control) => (
            <Controller
              control={form.control}
              name="weightKg"
              render={({ field }) => (
                <NumberInput
                  ref={field.ref}
                  value={field.value}
                  toText={(value) => weightToText(value, units)}
                  fromText={(text) => textToWeight(text, units)}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  {...control}
                />
              )}
            />
          )}
        </FormField>
      )}
      <FormError message={errors.root?.message} />
      {saved && !isDirty && (
        <p role="status" className="text-sm">
          Saved
        </p>
      )}
      <Button type="submit" disabled={isSubmitting}>
        {missing.length > 0 ? 'Calculate my targets' : 'Save'}
      </Button>
    </form>
  );
}
