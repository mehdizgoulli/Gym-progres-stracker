import { createExerciseSchema, loadTypeSchema, muscleGroupSchema } from '@gym/shared';
import type { Exercise, MuscleGroup } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { applyApiError } from '@/lib/form-errors';

import { createExercise } from '../api';
import { useInvalidateExercises } from '../hooks';
import { LOAD_TYPE_LABELS, MUSCLE_GROUP_LABELS } from '../labels';

interface CreateExerciseFormProps {
  initialName: string;
  initialMuscleGroup: MuscleGroup | undefined;
  onCreated: (exercise: Exercise) => void;
  onCancel: () => void;
}

export function CreateExerciseForm(props: CreateExerciseFormProps) {
  const invalidateExercises = useInvalidateExercises();
  const form = useForm({
    resolver: zodResolver(createExerciseSchema),
    defaultValues: {
      name: props.initialName,
      muscleGroup: props.initialMuscleGroup ?? 'CHEST',
      loadType: 'EXTERNAL' as const,
    },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (input) => {
    try {
      const exercise = await createExercise(input);
      void invalidateExercises();
      props.onCreated(exercise);
    } catch (error) {
      applyApiError(error, ['name', 'muscleGroup', 'loadType'], form.setError);
    }
  });

  return (
    <form
      method="post"
      noValidate
      aria-label="New custom exercise"
      className="space-y-4 rounded-md border p-4"
      onSubmit={(event) => void submit(event)}
    >
      <FormField label="Exercise name" error={errors.name?.message}>
        {(control) => <Input autoComplete="off" {...control} {...form.register('name')} />}
      </FormField>
      <FormField label="Main muscle" error={errors.muscleGroup?.message}>
        {(control) => (
          <Select {...control} {...form.register('muscleGroup')}>
            {muscleGroupSchema.options.map((group) => (
              <option key={group} value={group}>
                {MUSCLE_GROUP_LABELS[group]}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField label="Type" error={errors.loadType?.message}>
        {(control) => (
          <Select {...control} {...form.register('loadType')}>
            {loadTypeSchema.options.map((type) => (
              <option key={type} value={type}>
                {LOAD_TYPE_LABELS[type]}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormError message={errors.root?.message} />
      <div className="flex gap-2">
        <Button type="submit" size="sm" isPending={isSubmitting}>
          Create and add
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={props.onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
