import { nutrientsForPortion, portionGramsSchema } from '@gym/shared';
import type { Food } from '@gym/shared';
import { useState } from 'react';

import { FormError, FormField } from '@/components/form-field';
import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/form-errors';
import { decimalToText, parseDecimal } from '@/lib/parse-decimal';

import { describeNutrients, foodLabel } from '../format';

interface PortionFormProps {
  food: Food;
  initialGrams: number;
  submitLabel: string;
  isPending: boolean;
  error: unknown;
  onSubmit: (grams: number) => void;
  onEditFood: () => void;
  onBack: () => void;
}

export function PortionForm(props: PortionFormProps) {
  const { food, isPending, error } = props;
  const [grams, setGrams] = useState<number | null>(props.initialGrams);
  const [invalid, setInvalid] = useState<string>();
  const portion = portionGramsSchema.safeParse(grams);

  return (
    <form
      method="post"
      noValidate
      aria-label="Portion"
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setInvalid(portion.error?.issues[0]?.message);
        if (portion.success) props.onSubmit(portion.data);
      }}
    >
      <p className="font-medium break-words">{foodLabel(food)}</p>
      <FormField label="Portion in grams" error={invalid}>
        {(control) => (
          <NumberInput
            autoFocus
            value={grams}
            toText={decimalToText}
            fromText={parseDecimal}
            onValueChange={setGrams}
            onFocus={(event) => {
              event.target.select();
            }}
            {...control}
          />
        )}
      </FormField>
      <p className="text-sm text-muted-foreground">
        {portion.success
          ? describeNutrients(nutrientsForPortion(food.per100g, portion.data))
          : `Per 100 g: ${describeNutrients(food.per100g)}`}
      </p>
      <FormError message={error ? errorMessage(error) : undefined} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isPending}>
          {props.submitLabel}
        </Button>
        {food.source === 'CUSTOM' && (
          <Button type="button" variant="outline" onClick={props.onEditFood}>
            Correct food
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={props.onBack}>
          Back
        </Button>
      </div>
    </form>
  );
}
