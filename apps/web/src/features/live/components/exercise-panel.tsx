import { usesBarbell } from '@gym/shared';
import type { UnitSystem } from '@gym/shared';
import { Check } from 'lucide-react';
import { useState } from 'react';

import { Disc } from '@/components/discs';
import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { decimalToText, parseDecimal } from '@/lib/parse-decimal';
import { cn } from '@/lib/utils';
import { formatWeight, textToWeight, weightToText, weightUnit } from '@/lib/weight';

import { parseLiveSet } from '../live-workout';
import type { LiveExercise, LiveSet } from '../live-workout';

import { PlateBar } from './plate-bar';

interface ExercisePanelProps {
  exercise: LiveExercise;
  units: UnitSystem;
  onEdit: (set: number, changes: Partial<Omit<LiveSet, 'done'>>) => void;
  onTick: (set: number) => void;
  onUntick: (set: number) => void;
  onAddSet: () => void;
  onRemoveLastSet: () => void;
}

export function ExercisePanel(props: ExercisePanelProps) {
  const { exercise, units } = props;
  const [showPlates, setShowPlates] = useState(usesBarbell(exercise.name));
  const [errors, setErrors] = useState<Record<number, string | undefined>>({});
  const nextIndex = exercise.sets.findIndex((set) => !set.done);
  const focus = exercise.sets[nextIndex === -1 ? exercise.sets.length - 1 : nextIndex];

  const tick = (index: number, set: LiveSet) => {
    const parsed = parseLiveSet(set, exercise.isBodyweight);
    setErrors((current) => ({ ...current, [index]: 'error' in parsed ? parsed.error : undefined }));
    if ('input' in parsed) props.onTick(index);
  };

  return (
    <section aria-label={exercise.name} className="space-y-3">
      <div className="surface tile-tomato relative space-y-4 overflow-hidden">
        <Disc color="onTomato" className="absolute -top-16 -right-24 size-64" />
        <div className="relative max-w-[80%] space-y-2">
          <h2 className="font-display text-[clamp(2.25rem,9vw,3.5rem)] leading-[0.92] font-extrabold tracking-[-0.04em] break-words">
            {exercise.name}
          </h2>
          {exercise.toBeat && (
            <p className="font-semibold">
              To beat:{' '}
              {exercise.toBeat.weightKg === 0
                ? `${exercise.toBeat.reps} reps`
                : `${formatWeight(exercise.toBeat.weightKg, units)} × ${exercise.toBeat.reps}`}
            </p>
          )}
        </div>
        {!exercise.isBodyweight && (
          <div className="relative">
            {showPlates && focus?.weightKg != null && focus.weightKg > 0 ? (
              <PlateBar weightKg={focus.weightKg} units={units} />
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowPlates(true);
                }}
              >
                Show plates
              </Button>
            )}
          </div>
        )}
      </div>

      <ol aria-label={`Sets of ${exercise.name}`} className="space-y-2">
        {exercise.sets.map((set, index) => {
          const number = exercise.sets.slice(0, index + 1).filter((item) => !item.isWarmup).length;
          const label = set.isWarmup ? 'Warm-up' : `Set ${number}`;
          return (
            <li key={index} className="space-y-1">
              <div
                className={cn(
                  'grid grid-cols-[2.75rem_1fr_1fr_3.5rem] items-center gap-2 rounded-xl bg-card p-2 transition-colors',
                  set.done && 'tile-leaf bg-leaf text-foreground',
                )}
              >
                <button
                  type="button"
                  className="grid h-11 place-items-center rounded-md font-display text-xl font-extrabold outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`${label}: mark as ${set.isWarmup ? 'a working set' : 'a warm-up'}`}
                  aria-pressed={set.isWarmup}
                  disabled={set.done}
                  onClick={() => {
                    props.onEdit(index, { isWarmup: !set.isWarmup });
                  }}
                >
                  {set.isWarmup ? 'W' : number}
                </button>
                <div className="relative">
                  <NumberInput
                    aria-label={`${exercise.isBodyweight ? `Added ${weightUnit(units)}` : weightUnit(units)}, ${label}`}
                    key={`${units}-${set.done}`}
                    className="h-14 pr-9 font-display text-2xl font-bold"
                    readOnly={set.done}
                    value={set.weightKg}
                    placeholder={exercise.isBodyweight ? '0' : undefined}
                    toText={(value) => weightToText(value, units)}
                    fromText={(text) => textToWeight(text, units)}
                    onValueChange={(weightKg) => {
                      props.onEdit(index, { weightKg });
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-4.5 right-3 text-sm"
                  >
                    {weightUnit(units)}
                  </span>
                </div>
                <div className="relative">
                  <NumberInput
                    aria-label={`Reps, ${label}`}
                    key={String(set.done)}
                    inputMode="numeric"
                    className="h-14 pr-12 font-display text-2xl font-bold"
                    readOnly={set.done}
                    value={set.reps}
                    toText={decimalToText}
                    fromText={parseDecimal}
                    onValueChange={(reps) => {
                      props.onEdit(index, { reps });
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-4.5 right-3 text-sm"
                  >
                    reps
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={`${label} done`}
                  aria-pressed={set.done}
                  className={cn(
                    'grid size-14 place-items-center rounded-full outline-none transition duration-200 ease-spring active:scale-90 focus-visible:ring-[3px] focus-visible:ring-ring',
                    set.done
                      ? 'bg-leaf-deep text-ink'
                      : 'bg-muted text-muted-foreground hover:bg-accent',
                  )}
                  onClick={() => {
                    if (set.done) props.onUntick(index);
                    else tick(index, set);
                  }}
                >
                  <Check aria-hidden="true" className="size-7" strokeWidth={3} />
                </button>
              </div>
              {errors[index] !== undefined && (
                <p role="alert" className="px-2 text-sm text-destructive">
                  {errors[index]}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={props.onAddSet}>
          Add set
        </Button>
        <Button
          variant="ghost"
          disabled={exercise.sets.length === 0 || exercise.sets.at(-1)?.done}
          onClick={props.onRemoveLastSet}
        >
          Remove last
        </Button>
      </div>
    </section>
  );
}
