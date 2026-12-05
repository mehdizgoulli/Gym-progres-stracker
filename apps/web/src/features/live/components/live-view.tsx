'use client';

import { liveRecord, withSet } from '@gym/shared';
import type { ExerciseBests, LiveRecord, UnitSystem } from '@gym/shared';
import { Plus, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Disc } from '@/components/discs';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ExercisePicker } from '@/features/exercises';
import { useBests } from '@/features/progress';
import { useSaveSession } from '@/features/sessions';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { confirmAction } from '@/lib/confirm';
import { errorMessage } from '@/lib/form-errors';
import { useNow } from '@/lib/use-now';
import { cn } from '@/lib/utils';
import { formatWeight } from '@/lib/weight';

import { saveLiveWorkout } from '../live-store';
import { countSets, toLiveExercise, toSessionInput } from '../live-workout';
import type { LiveAction, LiveWorkout } from '../live-workout';

import { ExercisePanel } from './exercise-panel';

const ADD_REST_SECONDS = 30;
const VIBRATION_MS = [200, 100, 200];
const NO_BESTS: ExerciseBests = { e1rmKg: null, weightByReps: {} };

interface LiveViewProps {
  userId: string;
  workout: LiveWorkout;
  dispatch: (action: LiveAction) => void;
  /** Called before the workout is removed, so the page does not start a new one meanwhile. */
  onEnd: () => void;
}

export function LiveView({ userId, workout, dispatch, onEnd }: LiveViewProps) {
  const router = useRouter();
  const { units } = useUserSettings();
  const now = useNow();
  const save = useSaveSession(undefined);
  const [record, setRecord] = useState<{ exercise: string; record: LiveRecord }>();
  const [isPicking, setIsPicking] = useState(false);
  const bests = useLiveBests(workout);
  const exercise = workout.exercises[workout.current] ?? workout.exercises[0];
  const restLeft =
    workout.restEndsAt === null ? null : Math.ceil((workout.restEndsAt - now) / 1000);

  useEffect(() => {
    if (restLeft === null || restLeft > 0) return;
    dispatch({ type: 'stopRest' });
    // Only phones vibrate; elsewhere the message is enough.
    if ('vibrate' in navigator) navigator.vibrate(VIBRATION_MS);
    toast.success('Rest is over. Next set!');
  }, [restLeft, dispatch]);

  const finish = async () => {
    const { done, open } = countSets(workout);
    if (done === 0) {
      toast.error('Tick at least one set first');
      return;
    }
    if (open > 0) {
      const isConfirmed = await confirmAction({
        title: 'Finish the workout?',
        description: `${open} ${open === 1 ? 'set is' : 'sets are'} not ticked and will not be saved.`,
        confirmLabel: 'Save workout',
        cancelLabel: 'Keep training',
      });
      if (!isConfirmed) return;
    }
    save.mutate(toSessionInput(workout), {
      onSuccess: (session) => {
        onEnd();
        router.push(`/workouts/sessions/${session.id}`);
        saveLiveWorkout(userId, null);
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  const discard = async () => {
    const isConfirmed = await confirmAction({
      title: 'Discard this workout?',
      description: 'Nothing of it will be saved.',
      confirmLabel: 'Discard',
    });
    if (!isConfirmed) return;
    onEnd();
    router.push('/workouts');
    saveLiveWorkout(userId, null);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-28">
      <header className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Discard workout"
          onClick={() => void discard()}
        >
          <X aria-hidden="true" />
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl font-extrabold tracking-tight">
            {workout.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            <span className="sr-only">Training for </span>
            {Math.max(0, Math.floor((now - workout.startedAt) / 60_000))} min
          </p>
        </div>
        <Button isPending={save.isPending} onClick={() => void finish()}>
          Finish
        </Button>
      </header>

      <nav
        aria-label="Exercises of this workout"
        className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
      >
        <ul className="flex gap-2">
          {workout.exercises.map((item, index) => {
            const done = item.sets.filter((set) => set.done).length;
            return (
              <li key={item.exerciseId} className="shrink-0">
                <Button
                  size="sm"
                  variant={index === workout.current ? 'default' : 'outline'}
                  aria-current={index === workout.current ? 'step' : undefined}
                  onClick={() => {
                    dispatch({ type: 'select', index });
                  }}
                >
                  {item.name}
                  <span
                    className={cn(
                      'opacity-70',
                      done === item.sets.length && done > 0 && 'opacity-100',
                    )}
                  >
                    {done}/{item.sets.length}
                  </span>
                </Button>
              </li>
            );
          })}
          <li className="shrink-0">
            <Dialog
              title="Add an exercise"
              isOpen={isPicking}
              onOpenChange={setIsPicking}
              className="max-w-lg"
              trigger={
                <Button size="sm" variant="ghost">
                  <Plus aria-hidden="true" />
                  Add exercise
                </Button>
              }
            >
              <ExercisePicker
                selectedIds={new Set(workout.exercises.map((item) => item.exerciseId))}
                onPick={(picked) => {
                  dispatch({ type: 'addExercise', exercise: toLiveExercise(picked, undefined) });
                  setIsPicking(false);
                }}
              />
            </Dialog>
          </li>
        </ul>
      </nav>

      {exercise ? (
        <ExercisePanel
          key={`${exercise.exerciseId}-${units}`}
          exercise={exercise}
          units={units}
          onEdit={(set, changes) => {
            dispatch({ type: 'edit', exercise: workout.current, set, changes });
          }}
          onTick={(set) => {
            const logged = exercise.sets[set];
            const best = bests.get(exercise.exerciseId);
            const found =
              logged &&
              best &&
              liveRecord({ weightKg: logged.weightKg ?? 0, reps: logged.reps ?? 0 }, best);
            if (logged && !logged.isWarmup) bests.add(exercise.exerciseId, logged);
            dispatch({ type: 'tick', exercise: workout.current, set, now: Date.now() });
            if (found && !logged.isWarmup) setRecord({ exercise: exercise.name, record: found });
          }}
          onUntick={(set) => {
            dispatch({ type: 'untick', exercise: workout.current, set });
          }}
          onAddSet={() => {
            dispatch({ type: 'addSet', exercise: workout.current });
          }}
          onRemoveLastSet={() => {
            const removed = exercise.sets.at(-1);
            const index = workout.current;
            dispatch({ type: 'removeLastSet', exercise: index });
            if (!removed) return;
            toast.success('Set removed', {
              action: {
                label: 'Undo',
                onClick: () => {
                  dispatch({ type: 'restoreSet', exercise: index, set: removed });
                },
              },
            });
          }}
        />
      ) : (
        <div className="surface space-y-4 text-center">
          <p>Add the first exercise to start.</p>
          <Button
            size="lg"
            onClick={() => {
              setIsPicking(true);
            }}
          >
            <Plus aria-hidden="true" />
            Choose an exercise
          </Button>
        </div>
      )}

      {exercise && (
        <RestBar
          restLeft={restLeft}
          next={workout.exercises[workout.current + 1]?.name}
          onAdd={() => {
            dispatch({ type: 'addRest', seconds: ADD_REST_SECONDS });
          }}
          onSkip={() => {
            dispatch({ type: 'stopRest' });
          }}
          onNext={() => {
            dispatch({ type: 'select', index: workout.current + 1 });
          }}
        />
      )}

      <RecordSheet
        found={record}
        units={units}
        onClose={() => {
          setRecord(undefined);
        }}
      />
    </div>
  );
}

/** The bests from before today, plus the sets ticked since, so a record is celebrated once. */
function useLiveBests(workout: LiveWorkout) {
  const ids = workout.exercises.map((item) => item.exerciseId);
  const query = useBests(ids);
  const added = useRef(new Map<string, ExerciseBests>());
  return {
    get: (exerciseId: string): ExerciseBests | undefined => {
      if (!query.data) return undefined;
      return (
        added.current.get(exerciseId) ??
        query.data.find((item) => item.exerciseId === exerciseId) ??
        NO_BESTS
      );
    },
    add: (exerciseId: string, set: { weightKg: number | null; reps: number | null }) => {
      if (!query.data || set.reps === null || set.reps < 1) return;
      const current =
        added.current.get(exerciseId) ??
        query.data.find((item) => item.exerciseId === exerciseId) ??
        NO_BESTS;
      added.current.set(
        exerciseId,
        withSet({ weightKg: set.weightKg ?? 0, reps: set.reps }, current),
      );
    },
  };
}

interface RestBarProps {
  restLeft: number | null;
  next: string | undefined;
  onAdd: () => void;
  onSkip: () => void;
  onNext: () => void;
}

function RestBar({ restLeft, next, onAdd, onSkip, onNext }: RestBarProps) {
  const isResting = restLeft !== null && restLeft > 0;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div
        className={cn(
          'mx-auto flex min-h-18 max-w-2xl items-center gap-2 rounded-full py-2 pr-2 pl-6 shadow-xl transition-colors',
          isResting ? 'bg-lemon text-ink' : 'bg-card ring-1 ring-border',
        )}
      >
        {isResting ? (
          <>
            <p className="flex-1">
              <span className="sr-only">Rest: </span>
              <span role="timer" className="font-display text-4xl font-extrabold tabular-nums">
                {Math.floor(restLeft / 60)}:{String(restLeft % 60).padStart(2, '0')}
              </span>
            </p>
            <Button variant="ghost" className="hover:bg-ink/10" onClick={onAdd}>
              +30 s
            </Button>
            <Button className="bg-ink text-white hover:bg-ink/85" onClick={onSkip}>
              Skip rest
            </Button>
          </>
        ) : next !== undefined ? (
          <>
            <p className="min-w-0 flex-1 truncate text-sm font-semibold">Next: {next}</p>
            <Button onClick={onNext}>Next exercise</Button>
          </>
        ) : (
          <p className="flex-1 text-sm font-semibold">Last exercise. Finish when you are done.</p>
        )}
      </div>
    </div>
  );
}

interface RecordSheetProps {
  found: { exercise: string; record: LiveRecord } | undefined;
  units: UnitSystem;
  onClose: () => void;
}

function RecordSheet({ found, units, onClose }: RecordSheetProps) {
  const what = found?.record.kind === 'E1RM' ? 'Best estimated 1RM' : 'Heaviest for these reps';
  return (
    <Dialog
      title="New record!"
      isOpen={found !== undefined}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      className="tile-lemon relative overflow-hidden pt-52"
    >
      <Disc
        color="party"
        className="pointer-events-none absolute -top-28 left-1/2 size-72 -translate-x-1/2"
      />
      {found && (
        <div className="relative space-y-1">
          <p className="font-display text-2xl font-bold">{found.exercise}</p>
          <p className="font-semibold">
            {what}: {formatWeight(found.record.value, units, 1)}, was{' '}
            {formatWeight(found.record.previousValue, units, 1)}
          </p>
        </div>
      )}
      <Button size="lg" className="relative w-full" onClick={onClose}>
        Keep going
      </Button>
    </Dialog>
  );
}
