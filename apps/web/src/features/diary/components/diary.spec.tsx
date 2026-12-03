// @vitest-environment jsdom
import { nutrientsForPortion, sumNutrients } from '@gym/shared';
import type { Food, FoodLogEntry, NutritionGoal } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster } from '@/components/ui/toaster';
import { fetchNutritionGoal } from '@/features/nutrition/api';
import { ApiError } from '@/lib/api/api-error';
import { confirmAction } from '@/lib/confirm';

import * as api from '../api';

import { Diary } from './diary';

vi.mock('../api');
vi.mock('@/lib/confirm');
vi.mock('@/features/nutrition/api');

const food = (id: string, name: string, changes: Partial<Food['per100g']> = {}): Food => ({
  id,
  name,
  brand: null,
  source: 'CUSTOM',
  per100g: { kcal: 200, proteinG: 10, carbsG: 20, fatG: 5, ...changes },
});
const OATS_ID = '01936f0e-8c2b-7a3e-9c4d-000000000001';
const TUNA_ID = '01936f0e-8c2b-7a3e-9c4d-000000000002';
const oats = food(OATS_ID, 'Oats');
const tuna = food(TUNA_ID, 'Tuna', { carbsG: null });
const entry = (id: string, item: Food, grams: number): FoodLogEntry => ({
  id,
  mealType: 'BREAKFAST',
  grams,
  food: item,
});
const goal = { calories: 2000, proteinG: 150, carbsG: 200, fatG: 10 } as NutritionGoal;

function mockDay(entries: FoodLogEntry[]) {
  vi.mocked(api.fetchDay).mockImplementation((date) =>
    Promise.resolve({
      date,
      entries,
      totals: sumNutrients(
        entries.map((item) => nutrientsForPortion(item.food.per100g, item.grams)),
      ),
    }),
  );
}
function renderDiary() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Diary />
      <Toaster />
    </QueryClientProvider>,
  );
}
const panel = () => within(screen.getByRole('region', { name: 'Add food' }));
const apiError = (status: number, extra: object = {}) =>
  new ApiError({ type: 'about:blank', title: 'x', status, ...extra });

describe('Diary', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    mockDay([entry('e1', oats, 100), entry('e2', tuna, 150)]);
    vi.mocked(fetchNutritionGoal).mockResolvedValue({ goal, missing: [] });
    vi.mocked(api.fetchRecentFoods).mockResolvedValue([{ food: oats, lastGrams: 62.5 }]);
    vi.mocked(api.searchFoods).mockResolvedValue({ items: [tuna], nextCursor: null });
    vi.mocked(api.fetchMeals).mockResolvedValue({ items: [], nextCursor: null });
    vi.mocked(api.addEntries).mockResolvedValue([]);
  });
  afterEach(cleanup);

  it('compares the day with its targets, and admits what it does not know', async () => {
    renderDiary();
    const total = await screen.findByRole('region', { name: 'Day total' });
    expect(total.textContent).toContain('500of 2,000 kcal1,500 kcal left');
    expect(total.textContent).toContain('20*of 200 g');
    expect(total.textContent).toContain('3 g over');
    within(total).getByText(/Some foods do not say/);
  });

  it('offers to calculate targets when there are none', async () => {
    vi.mocked(fetchNutritionGoal).mockResolvedValue({ goal: null, missing: ['GOAL'] });
    renderDiary();
    const link = await screen.findByRole('link', { name: 'Calculate my targets' });
    expect(link.getAttribute('href')).toBe('/nutrition/targets');
  });

  it('adds a recent food with its last portion, then is ready for the next one', async () => {
    renderDiary();
    await userEvent.click(await screen.findByRole('button', { name: 'Add food to lunch' }));
    await userEvent.click(await panel().findByRole('button', { name: /^Oats/ }));
    expect(panel().getByLabelText<HTMLInputElement>('Portion in grams').value).toBe('62.5');
    await userEvent.keyboard('80{Enter}');

    const input = vi.mocked(api.addEntries).mock.calls[0]?.[0];
    expect(input).toMatchObject({ mealType: 'LUNCH', items: [{ foodId: OATS_ID, grams: 80 }] });
    const search = await panel().findByLabelText('Search foods');
    expect(document.activeElement).toBe(search);
  });

  it('does not steal the focus when the page opens', async () => {
    renderDiary();
    await panel().findByLabelText('Search foods');
    expect(document.activeElement).toBe(document.body);
  });

  it('asks Open Food Facts only on request, never while typing', async () => {
    const product = { code: '3017620422003', name: 'Nutella', brand: 'Ferrero' };
    vi.mocked(api.searchOpenFoodFacts).mockResolvedValue([product]);
    vi.mocked(api.importFood).mockResolvedValue(food('f9', 'Nutella'));
    renderDiary();
    await userEvent.type(await panel().findByLabelText('Search foods'), 'nutella');
    await waitFor(() => {
      expect(api.searchFoods).toHaveBeenCalled();
    });
    expect(api.searchOpenFoodFacts).not.toHaveBeenCalled();

    await userEvent.keyboard('{Enter}');
    await userEvent.click(await panel().findByRole('button', { name: 'Nutella (Ferrero)' }));
    expect(vi.mocked(api.searchOpenFoodFacts).mock.calls.map(([term]) => term)).toEqual([
      'nutella',
    ]);
    expect(vi.mocked(api.importFood).mock.calls[0]?.[0]).toBe('3017620422003');
    await panel().findByLabelText('Portion in grams');
  });

  it('explains why a product cannot be used', async () => {
    vi.mocked(api.searchOpenFoodFacts).mockResolvedValue([
      { code: '1234', name: 'Odd', brand: null },
    ]);
    const errors = [{ path: 'code', message: 'This product has no usable nutrition values.' }];
    vi.mocked(api.importFood).mockRejectedValue(apiError(400, { errors }));
    renderDiary();
    await userEvent.type(await panel().findByLabelText('Search foods'), 'odd{Enter}');
    await userEvent.click(await panel().findByRole('button', { name: 'Odd' }));
    await panel().findByText('This product has no usable nutrition values.');
  });

  it('creates a food from the search text and goes on to the portion', async () => {
    vi.mocked(api.saveFood).mockResolvedValue(food('f9', 'Couscous'));
    renderDiary();
    await userEvent.type(await panel().findByLabelText('Search foods'), 'Couscous');
    await userEvent.click(panel().getByRole('button', { name: 'Create a food' }));
    await userEvent.click(panel().getByRole('button', { name: 'Create food' }));
    await panel().findByText('Enter calories from 0 to 900');

    await userEvent.type(panel().getByLabelText(/^Calories/), '112');
    await userEvent.type(panel().getByLabelText('Protein (g)'), '3,8');
    await userEvent.click(panel().getByRole('button', { name: 'Create food' }));
    await panel().findByLabelText('Portion in grams');
    expect(vi.mocked(api.saveFood).mock.calls[0]).toEqual([
      undefined,
      {
        name: 'Couscous',
        brand: null,
        per100g: { kcal: 112, proteinG: 3.8, carbsG: null, fatG: null },
      },
    ]);
  });

  it('corrects a portion on leaving the field, but not to nonsense', async () => {
    vi.mocked(api.updateEntry).mockResolvedValue(entry('e1', oats, 120));
    renderDiary();
    const grams = await screen.findByLabelText('Grams of Oats');
    await userEvent.clear(grams);
    await userEvent.type(grams, '0{Enter}');
    await screen.findByText('Enter grams from 0.1 to 5000');
    expect(api.updateEntry).not.toHaveBeenCalled();

    await userEvent.clear(grams);
    await userEvent.type(grams, '120{Enter}');
    expect(vi.mocked(api.updateEntry).mock.calls.map(([input]) => input)).toEqual([
      { id: 'e1', grams: 120 },
    ]);
  });

  it('removes a food', async () => {
    renderDiary();
    await userEvent.click(await screen.findByRole('button', { name: 'Remove Tuna' }));
    expect(vi.mocked(api.deleteEntry).mock.calls[0]?.[0]).toBe('e2');
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(vi.mocked(api.addEntries).mock.lastCall?.[0]).toMatchObject({
      mealType: 'BREAKFAST',
      items: [{ foodId: TUNA_ID, grams: 150 }],
    });
  });

  it('saves a meal, and adds and deletes saved ones', async () => {
    vi.mocked(api.saveMeal).mockResolvedValue({ id: 'm1', name: 'x', items: [] });
    vi.mocked(api.applyMeal).mockResolvedValue([]);
    vi.mocked(api.fetchMeals).mockResolvedValue({
      items: [{ id: 'm1', name: 'Usual', items: [{ food: oats, grams: 100 }] }],
      nextCursor: null,
    });
    renderDiary();
    await userEvent.click(await screen.findByRole('button', { name: 'Save breakfast as a meal' }));
    const name = screen.getByLabelText<HTMLInputElement>('Name of the meal');
    expect(document.activeElement).toBe(name);
    await userEvent.keyboard('My breakfast');
    expect(name.value).toBe('My breakfast');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(vi.mocked(api.saveMeal).mock.calls[0]?.[0]).toEqual({
        name: 'My breakfast',
        items: [
          { foodId: OATS_ID, grams: 100 },
          { foodId: TUNA_ID, grams: 150 },
        ],
      });
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Add Usual to breakfast' }));
    expect(vi.mocked(api.applyMeal).mock.calls[0]?.[0]).toMatchObject({
      id: 'm1',
      mealType: 'BREAKFAST',
    });
    vi.mocked(confirmAction).mockResolvedValue(true);
    await userEvent.click(screen.getByRole('button', { name: 'Delete saved meal Usual' }));
    expect(vi.mocked(api.deleteMeal).mock.calls[0]?.[0]).toBe('m1');
  });

  it('moves between days, but not into the future', async () => {
    renderDiary();
    const day = screen.getByLabelText<HTMLInputElement>('Day');
    const today = day.value;
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next day' }).disabled).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    expect(day.value < today).toBe(true);
    expect(vi.mocked(fetchNutritionGoal).mock.lastCall?.[0]).toBe(day.value);
    await userEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(day.value).toBe(today);
  });

  it('keeps the portion when adding failed', async () => {
    vi.mocked(api.addEntries).mockRejectedValue(apiError(500));
    renderDiary();
    await userEvent.click(await panel().findByRole('button', { name: /^Oats/ }));
    await userEvent.keyboard('80{Enter}');
    await panel().findByRole('alert');
    expect(panel().getByLabelText<HTMLInputElement>('Portion in grams').value).toBe('80');
  });
});
