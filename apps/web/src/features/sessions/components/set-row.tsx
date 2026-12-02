import type { LoggedSet, UnitSystem } from '@gym/shared';
import type { KeyboardEvent } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import type { Control, FieldErrors } from 'react-hook-form';

import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { parseDecimal } from '@/lib/parse-decimal';
import { textToWeight, weightToText, weightUnit } from '@/lib/weight';

import type { SessionFields, SetFields } from '../session-form';

const numberToText = (value: number | null) =>
  value === null || Number.isNaN(value) ? '' : String(value);

interface SetRowProps {
  control: Control<SessionFields, unknown, SessionFields>;
  path: `exercises.${number}.sets.${number}`;
  setNumber: number;
  exerciseName: string;
  units: UnitSystem;
  previous: LoggedSet | undefined;
  targetReps: number | null;
  errors: FieldErrors<SetFields> | undefined;
  /** Enter: go to the next set, adding one after the last. */
  onNext: () => void;
  onRemove: () => void;
}

/**
 * Tab only visits weight, reps and RPE, so logging is type-Tab-type-Enter. The two buttons are left
 * out of the tab order and have shortcuts instead: Alt+W and Alt+Backspace.
 */
export function SetRow(props: SetRowProps) {
  const { control, path, setNumber, exerciseName, units, previous, errors } = props;
  const isWarmup = useWatch({ control, name: `${path}.isWarmup` });
  const label = `${exerciseName} set ${setNumber}`;
  const error = errors?.weightKg?.message ?? errors?.reps?.message ?? errors?.rpe?.message;

  return (
    <Controller
      control={control}
      name={`${path}.isWarmup`}
      render={({ field: warmup }) => {
        const toggleWarmup = () => {
          warmup.onChange(!isWarmup);
        };
        const onKeyDown = (event: KeyboardEvent) => {
          if (event.key === 'Enter') props.onNext();
          else if (event.altKey && event.code === 'KeyW') toggleWarmup();
          else if (event.altKey && event.key === 'Backspace') props.onRemove();
          else return;
          event.preventDefault();
        };

        return (
          <>
            <tr>
              <td className="py-1 pr-2">
                <Button
                  type="button"
                  variant={isWarmup ? 'secondary' : 'ghost'}
                  size="sm"
                  className="w-10 px-0"
                  tabIndex={-1}
                  aria-label={`Warm-up, ${label}`}
                  aria-pressed={isWarmup}
                  title="Mark as warm-up (Alt+W)"
                  onClick={toggleWarmup}
                >
                  {isWarmup ? 'W' : setNumber}
                </Button>
              </td>
              <td className="py-1 pr-2">
                <Controller
                  control={control}
                  name={`${path}.weightKg`}
                  render={({ field }) => (
                    <NumberInput
                      ref={field.ref}
                      data-weight-of-set={setNumber}
                      aria-label={`Weight in ${weightUnit(units)}, ${label}`}
                      aria-invalid={errors?.weightKg !== undefined}
                      placeholder={previous && weightToText(previous.weightKg, units)}
                      value={field.value}
                      toText={(value) => weightToText(value, units)}
                      fromText={(text) => textToWeight(text, units)}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      onKeyDown={onKeyDown}
                    />
                  )}
                />
              </td>
              <td className="py-1 pr-2">
                <Controller
                  control={control}
                  name={`${path}.reps`}
                  render={({ field }) => (
                    <NumberInput
                      ref={field.ref}
                      inputMode="numeric"
                      aria-label={`Reps, ${label}`}
                      aria-invalid={errors?.reps !== undefined}
                      placeholder={numberToText(previous?.reps ?? props.targetReps)}
                      value={field.value}
                      toText={numberToText}
                      fromText={parseDecimal}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      onKeyDown={onKeyDown}
                    />
                  )}
                />
              </td>
              <td className="py-1 pr-2">
                <Controller
                  control={control}
                  name={`${path}.rpe`}
                  render={({ field }) => (
                    <NumberInput
                      ref={field.ref}
                      aria-label={`RPE, ${label}`}
                      aria-invalid={errors?.rpe !== undefined}
                      placeholder={numberToText(previous?.rpe ?? null)}
                      value={field.value}
                      toText={numberToText}
                      fromText={parseDecimal}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      onKeyDown={onKeyDown}
                    />
                  )}
                />
              </td>
              <td className="py-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-8 px-0"
                  tabIndex={-1}
                  aria-label={`Remove ${label}`}
                  title="Remove set (Alt+Backspace)"
                  onClick={props.onRemove}
                >
                  <span aria-hidden="true">×</span>
                </Button>
              </td>
            </tr>
            {error !== undefined && (
              <tr>
                <td colSpan={5} role="alert" className="pb-2 text-sm text-destructive">
                  {error}
                </td>
              </tr>
            )}
          </>
        );
      }}
    />
  );
}
