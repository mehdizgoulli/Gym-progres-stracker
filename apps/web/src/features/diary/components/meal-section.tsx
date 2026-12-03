import { createMealTemplateSchema, nutrientsForPortion, sumNutrients } from '@gym/shared';
import type { FoodLogEntry, MealType } from '@gym/shared';
import { useState } from 'react';

import { FormError, FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/form-errors';

import { formatWhole } from '../format';
import { useSaveMeal } from '../hooks';
import { MEAL_LABELS } from '../labels';

import { EntryRow } from './entry-row';

interface MealSectionProps {
  mealType: MealType;
  entries: FoodLogEntry[];
  onAddFood: () => void;
}

export function MealSection({ mealType, entries, onAddFood }: MealSectionProps) {
  const label = MEAL_LABELS[mealType];
  const [isSaving, setIsSaving] = useState(false);
  const { kcal } = sumNutrients(
    entries.map(({ food, grams }) => nutrientsForPortion(food.per100g, grams)),
  );

  return (
    <section aria-label={label} className="space-y-2 rounded-md border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex-1 text-lg font-semibold tracking-tight">{label}</h2>
        {entries.length > 0 && (
          <span className="text-sm text-muted-foreground">{formatWhole(kcal)} kcal</span>
        )}
        <Button
          variant="outline"
          size="sm"
          aria-label={`Add food to ${label.toLowerCase()}`}
          onClick={onAddFood}
        >
          Add food
        </Button>
      </div>
      {entries.length > 0 && (
        <>
          <ul className="divide-y">
            {entries.map((entry) => (
              // A changed portion remounts the row, so its input shows what was saved.
              <EntryRow key={`${entry.id}-${entry.grams}`} entry={entry} />
            ))}
          </ul>
          {isSaving ? (
            <SaveMealForm
              defaultName={label}
              entries={entries}
              onClose={() => {
                setIsSaving(false);
              }}
            />
          ) : (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Save ${label.toLowerCase()} as a meal`}
              onClick={() => {
                setIsSaving(true);
              }}
            >
              Save as a meal
            </Button>
          )}
        </>
      )}
    </section>
  );
}

interface SaveMealFormProps {
  defaultName: string;
  entries: FoodLogEntry[];
  onClose: () => void;
}

function SaveMealForm({ defaultName, entries, onClose }: SaveMealFormProps) {
  const save = useSaveMeal();
  const [name, setName] = useState(defaultName);
  const [invalid, setInvalid] = useState<string>();

  const submit = () => {
    const items = entries.map(({ food, grams }) => ({ foodId: food.id, grams }));
    const result = createMealTemplateSchema.safeParse({ name, items });
    setInvalid(result.error?.issues[0]?.message);
    if (result.success) save.mutate(result.data, { onSuccess: onClose });
  };

  return (
    <form
      method="post"
      noValidate
      className="space-y-2 border-t pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <FormField label="Name of the meal" error={invalid}>
        {(control) => (
          <Input
            autoFocus
            autoComplete="off"
            value={name}
            onFocus={(event) => {
              event.target.select();
            }}
            onChange={(event) => {
              setName(event.target.value);
            }}
            {...control}
          />
        )}
      </FormField>
      <FormError message={save.isError ? errorMessage(save.error) : undefined} />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={save.isPending}>
          Save meal
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
