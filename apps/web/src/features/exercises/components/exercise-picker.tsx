'use client';

import { muscleGroupSchema } from '@gym/shared';
import type { Exercise, MuscleGroup } from '@gym/shared';
import { useState } from 'react';

import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebouncedValue } from '@/lib/use-debounced-value';

import { useExercises } from '../hooks';
import { MUSCLE_GROUP_LABELS } from '../labels';

import { CreateExerciseForm } from './create-exercise-form';

interface ExercisePickerProps {
  selectedIds: ReadonlySet<string>;
  onPick: (exercise: Exercise) => void;
}

/** Contains its own form, so it must not be rendered inside another one. */
export function ExercisePicker({ selectedIds, onPick }: ExercisePickerProps) {
  const [search, setSearch] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>();
  const [isCreating, setIsCreating] = useState(false);

  return (
    <section aria-label="Add exercises" className="space-y-4">
      <div className="flex gap-2">
        <Input
          type="search"
          aria-label="Search exercises"
          placeholder="Search exercises"
          maxLength={80}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
          }}
        />
        <Select
          aria-label="Filter by muscle"
          className="w-40 shrink-0"
          value={muscleGroup ?? ''}
          onChange={(event) => {
            setMuscleGroup(muscleGroupSchema.safeParse(event.target.value).data);
          }}
        >
          <option value="">All muscles</option>
          {muscleGroupSchema.options.map((group) => (
            <option key={group} value={group}>
              {MUSCLE_GROUP_LABELS[group]}
            </option>
          ))}
        </Select>
      </div>
      {isCreating ? (
        <CreateExerciseForm
          initialName={search}
          initialMuscleGroup={muscleGroup}
          onCancel={() => {
            setIsCreating(false);
          }}
          onCreated={(exercise) => {
            setIsCreating(false);
            onPick(exercise);
          }}
        />
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setIsCreating(true);
          }}
        >
          Create a custom exercise
        </Button>
      )}
      <ExerciseResults
        search={useDebouncedValue(search.trim())}
        muscleGroup={muscleGroup}
        selectedIds={selectedIds}
        onPick={onPick}
      />
    </section>
  );
}

function ExerciseResults({
  search,
  muscleGroup,
  selectedIds,
  onPick,
}: ExercisePickerProps & { search: string; muscleGroup: MuscleGroup | undefined }) {
  const query = useExercises({ search, muscleGroup });
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const exercises = query.data.pages.flatMap((page) => page.items);
  if (exercises.length === 0) {
    return <p className="text-sm text-muted-foreground">No exercise matches your search.</p>;
  }

  return (
    <div className="space-y-2">
      <ul aria-label="Exercises" className="max-h-96 divide-y overflow-y-auto rounded-md border">
        {exercises.map((exercise) => {
          const isSelected = selectedIds.has(exercise.id);
          return (
            <li key={exercise.id}>
              <button
                type="button"
                disabled={isSelected}
                aria-label={isSelected ? `${exercise.name}, added` : `Add ${exercise.name}`}
                className="flex w-full items-baseline justify-between gap-4 px-3 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent disabled:opacity-50"
                onClick={() => {
                  onPick(exercise);
                }}
              >
                <span className="min-w-0 break-words">{exercise.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {isSelected ? 'Added' : MUSCLE_GROUP_LABELS[exercise.muscleGroup]}
                  {exercise.isCustom && !isSelected && ' · Custom'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {query.hasNextPage && (
        <Button
          variant="ghost"
          size="sm"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Show more
        </Button>
      )}
    </div>
  );
}
