import { mealTypeSchema } from '@gym/shared';
import type { Food, MealType } from '@gym/shared';
import { useState } from 'react';

import { Select } from '@/components/ui/select';

import { useAddEntries } from '../hooks';
import { MEAL_LABELS } from '../labels';

import { FoodForm } from './food-form';
import { FoodSearch } from './food-search';
import { PortionForm } from './portion-form';
import { SavedMeals } from './saved-meals';

type Step =
  | { name: 'search' }
  | { name: 'create' }
  | { name: 'portion'; food: Food; grams: number }
  | { name: 'correct'; food: Food; grams: number };

interface AddFoodPanelProps {
  /** Put the cursor in the search. Not on page load, where it would scroll past the day on phones. */
  autoFocus: boolean;
  date: string;
  mealType: MealType;
  onMealTypeChange: (mealType: MealType) => void;
}

/** Search, pick, type the grams, Enter; then it is ready for the next food. */
export function AddFoodPanel({ autoFocus, date, mealType, onMealTypeChange }: AddFoodPanelProps) {
  const [step, setStep] = useState<Step>({ name: 'search' });
  const [hasReturned, setHasReturned] = useState(false);
  const [searchText, setSearchText] = useState('');
  const addEntries = useAddEntries();

  const backToSearch = () => {
    setHasReturned(true);
    setStep({ name: 'search' });
  };
  const choose = (food: Food, grams: number) => {
    addEntries.reset();
    setStep({ name: 'portion', food, grams });
  };
  const add = (food: Food, grams: number) => {
    addEntries.mutate(
      { date, mealType, items: [{ foodId: food.id, grams }] },
      {
        onSuccess: () => {
          setSearchText('');
          backToSearch();
        },
      },
    );
  };

  return (
    <section aria-label="Add food" className="space-y-4 rounded-md border bg-card p-4">
      <div className="flex items-center gap-4">
        <h2 className="flex-1 text-lg font-semibold tracking-tight">Add food</h2>
        <Select
          aria-label="Meal"
          className="w-36"
          value={mealType}
          onChange={(event) => {
            onMealTypeChange(mealTypeSchema.parse(event.target.value));
          }}
        >
          {mealTypeSchema.options.map((option) => (
            <option key={option} value={option}>
              {MEAL_LABELS[option]}
            </option>
          ))}
        </Select>
      </div>
      {step.name === 'search' && (
        <FoodSearch
          autoFocus={autoFocus || hasReturned}
          text={searchText}
          onTextChange={setSearchText}
          onPick={choose}
          onCreate={() => {
            setStep({ name: 'create' });
          }}
        />
      )}
      {step.name === 'create' && (
        <FoodForm
          initialName={searchText.trim()}
          onCancel={backToSearch}
          onSaved={(food) => {
            choose(food, 100);
          }}
        />
      )}
      {step.name === 'portion' && (
        <PortionForm
          key={step.food.id}
          food={step.food}
          initialGrams={step.grams}
          submitLabel={`Add to ${MEAL_LABELS[mealType].toLowerCase()}`}
          isPending={addEntries.isPending}
          error={addEntries.error}
          onSubmit={(grams) => {
            add(step.food, grams);
          }}
          onEditFood={() => {
            setStep({ ...step, name: 'correct' });
          }}
          onBack={backToSearch}
        />
      )}
      {step.name === 'correct' && (
        <FoodForm
          food={step.food}
          initialName={step.food.name}
          onCancel={() => {
            choose(step.food, step.grams);
          }}
          onSaved={(food) => {
            choose(food, step.grams);
          }}
        />
      )}
      <div className="space-y-2 border-t pt-4">
        <h3 className="text-sm font-medium">Saved meals</h3>
        <SavedMeals date={date} mealType={mealType} />
      </div>
    </section>
  );
}
