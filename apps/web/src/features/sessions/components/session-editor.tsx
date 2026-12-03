'use client';

import { SESSION_MAX_EXERCISES, todayInTimezone } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { SortableCard } from '@/components/sortable-card';
import { SortableList } from '@/components/sortable-list';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ExercisePicker } from '@/features/exercises';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { applyApiError } from '@/lib/form-errors';
import { useUnsavedChangesGuard } from '@/lib/use-unsaved-changes-guard';

import { useLastPerformances, useSaveSession } from '../hooks';
import { sessionFormSchema, toExerciseFields, toSessionInput } from '../session-form';
import type { SessionFields } from '../session-form';

import { ExerciseLog } from './exercise-log';

interface SessionEditorProps {
  initialFields: SessionFields;
  templateId?: string | null;
  /** Set when editing an existing session. */
  sessionId?: string;
}

export function SessionEditor({ initialFields, templateId, sessionId }: SessionEditorProps) {
  const router = useRouter();
  const { units, timezone } = useUserSettings();
  const save = useSaveSession(sessionId);
  const form = useForm({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: initialFields,
  });
  const { fields, append, remove, move } = useFieldArray({
    control: form.control,
    name: 'exercises',
  });
  const { errors, isSubmitting, isDirty } = form.formState;
  useUnsavedChangesGuard(isDirty);

  const exerciseIds = fields.map((field) => field.exerciseId);
  const lastPerformances = useLastPerformances({
    // Sorted, so reordering exercises does not ask the API again.
    exerciseIds: [...exerciseIds].sort(),
    onOrBefore: useWatch({ control: form.control, name: 'date' }),
    excludeSessionId: sessionId,
  });

  const submit = form.handleSubmit(async (values) => {
    try {
      const session = await save.mutateAsync(toSessionInput(values, templateId ?? null));
      router.push(`/workouts/sessions/${session.id}`);
    } catch (error) {
      applyApiError(error, ['date', 'name', 'notes', 'exercises'], form.setError);
    }
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
      <form method="post" noValidate className="space-y-4" onSubmit={(event) => void submit(event)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Date" error={errors.date?.message}>
            {(control) => (
              <Input
                type="date"
                max={todayInTimezone(timezone, new Date())}
                {...control}
                {...form.register('date')}
              />
            )}
          </FormField>
          <FormField label="Workout name" error={errors.name?.message}>
            {(control) => <Input autoComplete="off" {...control} {...form.register('name')} />}
          </FormField>
        </div>
        {fields.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground">
            Add exercises from the list.
          </p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              Tab: next cell · Enter: next set · Alt+W: warm-up · Alt+Backspace: remove set. Empty
              rows are not saved.
            </p>
            <SortableList items={fields} onMove={move}>
              <ol aria-label="Exercises in this workout" className="space-y-4">
                {fields.map((field, index) => (
                  <SortableCard key={field.id} id={field.id} name={field.name}>
                    {(handle) => (
                      <ExerciseLog
                        form={form}
                        index={index}
                        exercise={field}
                        units={units}
                        last={lastPerformances.data?.find(
                          (item) => item.exerciseId === field.exerciseId,
                        )}
                        handle={handle}
                        onRemove={() => {
                          remove(index);
                        }}
                      />
                    )}
                  </SortableCard>
                ))}
              </ol>
            </SortableList>
          </>
        )}
        <FormField label="Notes" error={errors.notes?.message}>
          {(control) => <Textarea rows={3} {...control} {...form.register('notes')} />}
        </FormField>
        <FormError
          message={
            errors.exercises?.message ?? errors.exercises?.root?.message ?? errors.root?.message
          }
        />
        <div className="flex gap-2">
          <Button type="submit" isPending={isSubmitting}>
            Save workout
          </Button>
          <Button variant="ghost" asChild>
            <Link href={sessionId === undefined ? '/workouts' : `/workouts/sessions/${sessionId}`}>
              Cancel
            </Link>
          </Button>
        </div>
      </form>
      {fields.length < SESSION_MAX_EXERCISES && (
        <ExercisePicker
          selectedIds={new Set(exerciseIds)}
          onPick={(exercise) => {
            append(toExerciseFields(exercise), { shouldFocus: false });
            form.clearErrors('exercises');
          }}
        />
      )}
    </div>
  );
}
