import { SETS_PER_EXERCISE_MAX } from '@gym/shared';
import type { LastPerformance, UnitSystem } from '@gym/shared';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useFieldArray } from 'react-hook-form';
import type { UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format-date';
import { weightToText, weightUnit } from '@/lib/weight';

import { emptySet } from '../session-form';
import type { ExerciseFields, SessionFields } from '../session-form';

import { SetRow } from './set-row';

interface ExerciseLogProps {
  form: UseFormReturn<SessionFields, unknown, SessionFields>;
  index: number;
  exercise: ExerciseFields;
  units: UnitSystem;
  last: LastPerformance | undefined;
  handle: ReactNode;
  onRemove: () => void;
}

export function ExerciseLog({
  form,
  index,
  exercise,
  units,
  last,
  handle,
  onRemove,
}: ExerciseLogProps) {
  const path = `exercises.${index}.sets` as const;
  const { fields, append, remove } = useFieldArray({ control: form.control, name: path });
  const canAdd = fields.length < SETS_PER_EXERCISE_MAX;

  const tableRef = useRef<HTMLTableElement>(null);

  // react-hook-form moves focus asynchronously, so fast typing would land in the previous cell.
  // Focusing the element ourselves, after flushing any new row to the DOM, is immediate.
  const focusSet = (setNumber: number) => {
    tableRef.current
      ?.querySelector<HTMLInputElement>(`[data-weight-of-set="${setNumber}"]`)
      ?.focus();
  };
  const addSet = () => {
    if (!canAdd) return;
    flushSync(() => {
      append(emptySet(), { shouldFocus: false });
    });
    focusSet(fields.length + 1);
  };
  const removeSet = (setIndex: number) => {
    flushSync(() => {
      remove(setIndex);
    });
    focusSet(Math.max(setIndex, 1));
  };

  return (
    <div className="space-y-2 p-3">
      <div className="flex items-center gap-2">
        {handle}
        <h3 className="min-w-0 flex-1 font-medium break-words">{exercise.name}</h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Remove ${exercise.name}`}
          onClick={onRemove}
        >
          Remove
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {last
          ? `Last time, ${formatDate(last.date)}: ${summarizeSets(last, units)}`
          : 'No earlier session with this exercise.'}
      </p>
      <table ref={tableRef} className="w-full max-w-md table-fixed text-sm">
        <caption className="sr-only">Sets of {exercise.name}</caption>
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th scope="col" className="w-12 font-normal">
              Set
            </th>
            <th scope="col" className="font-normal">
              {exercise.isBodyweight ? `Added ${weightUnit(units)}` : weightUnit(units)}
            </th>
            <th scope="col" className="font-normal">
              Reps
            </th>
            <th scope="col" className="font-normal">
              RPE
            </th>
            <td className="w-8" />
          </tr>
        </thead>
        <tbody>
          {fields.map((field, setIndex) => (
            <SetRow
              key={field.id}
              control={form.control}
              path={`${path}.${setIndex}`}
              setNumber={setIndex + 1}
              exerciseName={exercise.name}
              units={units}
              previous={last?.sets[setIndex]}
              targetReps={exercise.targetReps}
              errors={form.formState.errors.exercises?.[index]?.sets?.[setIndex]}
              onNext={() => {
                if (setIndex + 1 < fields.length) focusSet(setIndex + 2);
                else addSet();
              }}
              onRemove={() => {
                removeSet(setIndex);
              }}
            />
          ))}
        </tbody>
      </table>
      <Button type="button" variant="outline" size="sm" disabled={!canAdd} onClick={addSet}>
        Add set
      </Button>
    </div>
  );
}

function summarizeSets(last: LastPerformance, units: UnitSystem): string {
  const working = last.sets.filter((set) => !set.isWarmup);
  if (working.length === 0) return 'warm-ups only';
  return working
    .map(({ weightKg, reps }) =>
      weightKg === 0 ? `${reps} reps` : `${weightToText(weightKg, units)} × ${reps}`,
    )
    .join(', ');
}
