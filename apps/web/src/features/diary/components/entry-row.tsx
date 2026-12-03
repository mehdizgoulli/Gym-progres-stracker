import { nutrientsForPortion, portionGramsSchema } from '@gym/shared';
import type { FoodLogEntry } from '@gym/shared';
import { X } from 'lucide-react';
import { useState } from 'react';

import { FormError } from '@/components/form-field';
import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/form-errors';
import { decimalToText, parseDecimal } from '@/lib/parse-decimal';

import { describeNutrients, foodLabel } from '../format';
import { useDeleteEntry, useUpdateEntry } from '../hooks';

/** The portion is saved when the field is left or Enter is pressed. */
export function EntryRow({ date, entry }: { date: string; entry: FoodLogEntry }) {
  const { id, food, grams } = entry;
  const label = foodLabel(food);
  const update = useUpdateEntry();
  const remove = useDeleteEntry(date);
  const [typedGrams, setTypedGrams] = useState<number | null>(grams);
  const [invalid, setInvalid] = useState<string>();
  const failure = update.error ?? remove.error;

  const save = () => {
    const result = portionGramsSchema.safeParse(typedGrams);
    setInvalid(result.error?.issues[0]?.message);
    if (result.success && result.data !== grams) update.mutate({ id, grams: result.data });
  };

  return (
    <li className="space-y-1 py-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium break-words">{label}</p>
          <p className="text-xs text-muted-foreground">
            {describeNutrients(nutrientsForPortion(food.per100g, grams))}
          </p>
        </div>
        <NumberInput
          aria-label={`Grams of ${label}`}
          aria-invalid={invalid !== undefined}
          className="w-20 text-right"
          value={typedGrams}
          toText={decimalToText}
          fromText={parseDecimal}
          onValueChange={setTypedGrams}
          onBlur={save}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        <span aria-hidden="true" className="text-sm text-muted-foreground">
          g
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remove ${label}`}
          disabled={remove.isPending}
          onClick={() => {
            remove.mutate(entry);
          }}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      <FormError message={invalid ?? (failure ? errorMessage(failure) : undefined)} />
    </li>
  );
}
