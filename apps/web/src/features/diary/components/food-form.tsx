import { KCAL_PER_100G_MAX, MACRO_NAMES, foodInputSchema } from '@gym/shared';
import type { Food, FoodInput, Nutrients } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import type { Resolver } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { applyApiError } from '@/lib/form-errors';
import { decimalToText, parseDecimal } from '@/lib/parse-decimal';

import { useSaveFood } from '../hooks';
import { MACRO_LABELS } from '../labels';

/** Calories start empty; the schema insists on a number. */
interface FoodFields {
  name: string;
  brand: string;
  per100g: Omit<Nutrients, 'kcal'> & { kcal: number | null };
}

interface FoodFormProps {
  /** Correct this food instead of creating one. */
  food?: Food;
  initialName: string;
  onSaved: (food: Food) => void;
  onCancel: () => void;
}

export function FoodForm({ food, initialName, onSaved, onCancel }: FoodFormProps) {
  const save = useSaveFood(food?.id);
  const form = useForm<FoodFields, unknown, FoodInput>({
    resolver: zodResolver(foodInputSchema) as unknown as Resolver<FoodFields, unknown, FoodInput>,
    defaultValues: {
      name: food?.name ?? initialName,
      brand: food?.brand ?? '',
      per100g: food?.per100g ?? { kcal: null, proteinG: null, carbsG: null, fatG: null },
    },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (input) => {
    try {
      onSaved(await save.mutateAsync(input));
    } catch (error) {
      applyApiError(error, ['name', 'brand'], form.setError);
    }
  });

  const numberField = (name: keyof Nutrients, label: string) => (
    <FormField key={name} label={label} error={errors.per100g?.[name]?.message}>
      {(control) => (
        <Controller
          control={form.control}
          name={`per100g.${name}`}
          render={({ field }) => (
            <NumberInput
              ref={field.ref}
              value={field.value}
              toText={decimalToText}
              fromText={parseDecimal}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              {...control}
            />
          )}
        />
      )}
    </FormField>
  );

  return (
    <form
      method="post"
      noValidate
      aria-label={food ? 'Correct food' : 'New food'}
      className="space-y-4"
      onSubmit={(event) => void submit(event)}
    >
      <FormField label="Name" error={errors.name?.message}>
        {(control) => (
          <Input autoFocus autoComplete="off" {...control} {...form.register('name')} />
        )}
      </FormField>
      <FormField label="Brand (optional)" error={errors.brand?.message}>
        {(control) => <Input autoComplete="off" {...control} {...form.register('brand')} />}
      </FormField>
      <fieldset className="space-y-4">
        <legend className="text-sm text-muted-foreground">
          Per 100 g, as on the label. Leave empty what you do not know.
        </legend>
        <div className="grid grid-cols-2 gap-4">
          {numberField('kcal', `Calories (0 to ${KCAL_PER_100G_MAX} kcal)`)}
          {MACRO_NAMES.map((name) => numberField(name, `${MACRO_LABELS[name]} (g)`))}
        </div>
      </fieldset>
      {food && (
        <p className="text-xs text-muted-foreground">This also corrects the days already logged.</p>
      )}
      <FormError message={errors.root?.message} />
      <div className="flex gap-2">
        <Button type="submit" isPending={isSubmitting}>
          {food ? 'Save food' : 'Create food'}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
