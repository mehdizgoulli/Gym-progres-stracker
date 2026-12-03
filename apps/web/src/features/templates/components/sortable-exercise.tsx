import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { TARGET_REPS_MAX, TARGET_SETS_MAX } from '@gym/shared';
import type { UseFormRegisterReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface SortableExerciseProps {
  id: string;
  name: string;
  setsField: UseFormRegisterReturn;
  repsField: UseFormRegisterReturn;
  setsError: string | undefined;
  repsError: string | undefined;
  onRemove: () => void;
}

export function SortableExercise(props: SortableExerciseProps) {
  const { id, name, setsError, repsError } = props;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition } =
    useSortable({ id });
  const error = setsError ?? repsError;

  return (
    <li
      ref={setNodeRef}
      // Only vertical movement makes sense in a single column.
      style={{
        transform: CSS.Translate.toString(transform && { ...transform, x: 0 }),
        transition,
      }}
      className="flex flex-wrap items-center gap-2 rounded-md border bg-card px-2 py-2"
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="cursor-grab touch-none rounded-sm px-2 py-1 text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        {...attributes}
        {...listeners}
        aria-label={`Move ${name}`}
      >
        <span aria-hidden="true">⠿</span>
      </button>
      <span className="min-w-32 flex-1 text-sm font-medium break-words">{name}</span>
      <Input
        inputMode="numeric"
        autoComplete="off"
        className="w-14 text-center"
        aria-label={`Sets for ${name}, 1 to ${TARGET_SETS_MAX}`}
        aria-invalid={setsError !== undefined}
        {...props.setsField}
      />
      <span aria-hidden="true" className="text-sm text-muted-foreground">
        ×
      </span>
      <Input
        inputMode="numeric"
        autoComplete="off"
        className="w-14 text-center"
        aria-label={`Reps for ${name}, 1 to ${TARGET_REPS_MAX}`}
        aria-invalid={repsError !== undefined}
        {...props.repsField}
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Remove ${name}`}
        onClick={props.onRemove}
      >
        Remove
      </Button>
      {error !== undefined && (
        <p role="alert" className="w-full text-sm text-destructive">
          {error}
        </p>
      )}
    </li>
  );
}
