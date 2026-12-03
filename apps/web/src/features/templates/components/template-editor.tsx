'use client';

import { TEMPLATE_MAX_EXERCISES, createWorkoutTemplateSchema } from '@gym/shared';
import type { Exercise, WorkoutTemplate } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { SortableList } from '@/components/sortable-list';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ExercisePicker } from '@/features/exercises';
import { applyApiError } from '@/lib/form-errors';

import { useSaveTemplate } from '../hooks';

import { SortableExercise } from './sortable-exercise';

const DEFAULT_TARGETS = { targetSets: 3, targetReps: 10 };
const WORKOUTS_PATH = '/workouts';

export function TemplateEditor({ template }: { template?: WorkoutTemplate }) {
  const router = useRouter();
  const save = useSaveTemplate(template?.id);
  // The form only holds ids and targets, like the API input; names are looked up here.
  const [names, setNames] = useState<ReadonlyMap<string, string>>(
    () => new Map(template?.exercises.map(({ exercise }) => [exercise.id, exercise.name])),
  );
  const form = useForm({
    resolver: zodResolver(createWorkoutTemplateSchema),
    defaultValues: {
      name: template?.name ?? '',
      exercises:
        template?.exercises.map(({ exercise, targetSets, targetReps }) => ({
          exerciseId: exercise.id,
          targetSets,
          targetReps,
        })) ?? [],
    },
  });
  const { fields, append, remove, move } = useFieldArray({
    control: form.control,
    name: 'exercises',
  });
  const { errors, isSubmitting } = form.formState;
  const items = fields.map((field) => ({
    id: field.id,
    name: names.get(field.exerciseId) ?? 'Exercise',
  }));

  const addExercise = (exercise: Exercise) => {
    setNames((current) => new Map(current).set(exercise.id, exercise.name));
    append({ exerciseId: exercise.id, ...DEFAULT_TARGETS }, { shouldFocus: false });
    form.clearErrors('exercises');
  };

  const submit = form.handleSubmit(async (input) => {
    try {
      await save.mutateAsync(input);
      router.push(WORKOUTS_PATH);
    } catch (error) {
      applyApiError(error, ['name', 'exercises'], form.setError);
    }
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
      <form method="post" noValidate className="space-y-4" onSubmit={(event) => void submit(event)}>
        <FormField label="Template name" error={errors.name?.message}>
          {(control) => (
            <Input
              autoComplete="off"
              placeholder="Push day"
              {...control}
              {...form.register('name')}
            />
          )}
        </FormField>
        {fields.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground">
            Add exercises from the list.
          </p>
        ) : (
          <SortableList items={items} onMove={move}>
            <p aria-hidden="true" className="text-right text-xs text-muted-foreground">
              Sets × reps
            </p>
            <ol aria-label="Exercises in this template" className="space-y-2">
              {items.map(({ id, name }, index) => (
                <SortableExercise
                  key={id}
                  id={id}
                  name={name}
                  setsField={form.register(`exercises.${index}.targetSets`, {
                    valueAsNumber: true,
                  })}
                  repsField={form.register(`exercises.${index}.targetReps`, {
                    valueAsNumber: true,
                  })}
                  setsError={errors.exercises?.[index]?.targetSets?.message}
                  repsError={errors.exercises?.[index]?.targetReps?.message}
                  onRemove={() => {
                    remove(index);
                  }}
                />
              ))}
            </ol>
          </SortableList>
        )}
        <FormError
          message={
            errors.exercises?.message ?? errors.exercises?.root?.message ?? errors.root?.message
          }
        />
        <div className="flex gap-2">
          <Button type="submit" isPending={isSubmitting}>
            Save template
          </Button>
          <Button variant="ghost" asChild>
            <Link href={WORKOUTS_PATH}>Cancel</Link>
          </Button>
        </div>
      </form>
      {fields.length < TEMPLATE_MAX_EXERCISES ? (
        <ExercisePicker
          selectedIds={new Set(fields.map((field) => field.exerciseId))}
          onPick={addExercise}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          A template can have at most {TEMPLATE_MAX_EXERCISES} exercises.
        </p>
      )}
    </div>
  );
}
