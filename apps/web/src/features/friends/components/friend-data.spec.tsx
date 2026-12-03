// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/lib/auth/session';

import { FriendBodyWeight, FriendMeasurements } from './friend-body';
import { FriendNutrition } from './friend-nutrition';

// jsdom has no layout, so drawings are not tested here.
vi.mock('next/dynamic', () => ({ default: () => () => null }));

const request = vi.spyOn(apiClient, 'request');
const requestedPaths = () => request.mock.calls.map(([path]) => path.replace(/\?.*/, ''));

function renderWithQueries(ui: ReactNode) {
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
}

// These mock only the network, to see which data is really asked for.
describe('data of a friend', () => {
  beforeEach(() => {
    request.mockReset();
  });
  afterEach(cleanup);

  it('shows a day with targets and nothing to change', async () => {
    const food = {
      id: 'f',
      name: 'Rice',
      brand: null,
      source: 'USDA',
      per100g: { kcal: 130, proteinG: 2.7, carbsG: 28, fatG: 0.3 },
    };
    const totals = { kcal: 260, proteinG: 5.4, carbsG: 56, fatG: 0.6, incomplete: [] };
    const targets = { calories: 2000, proteinG: 150, carbsG: 200, fatG: 60 };
    request.mockImplementation((path) =>
      Promise.resolve(
        (path.includes('targets')
          ? { targets }
          : {
              date: '2026-12-03',
              entries: [{ id: 'e', mealType: 'LUNCH', grams: 200, food }],
              totals,
            }) as never,
      ),
    );
    renderWithQueries(<FriendNutrition friendId="f1" />);
    await screen.findByText('Rice, 200 g');
    screen.getByText('of 2,000 kcal');
    expect(screen.queryByLabelText(/^Grams/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Add food|Remove/ })).toBeNull();
    expect(requestedPaths().sort()).toEqual([
      '/friends/f1/food-log',
      '/friends/f1/nutrition-targets',
    ]);
  });

  it('asks for body weight and measurements separately', async () => {
    request.mockResolvedValue([{ date: '2026-12-01', value: 80, average: 80 }] as never);
    renderWithQueries(<FriendBodyWeight friendId="f1" />);
    await screen.findByText('80 kg on Tue, Dec 1, 2026.');
    cleanup();
    renderWithQueries(<FriendMeasurements friendId="f1" />);
    await screen.findByText('80 cm on Tue, Dec 1, 2026.');
    const select = screen.getByLabelText('Measurement');
    expect(select.textContent).not.toContain('Body weight');
    await userEvent.selectOptions(select, 'Chest');
    expect(request.mock.lastCall?.[0]).toContain('type=CHEST');
    expect([...new Set(requestedPaths())]).toEqual([
      '/friends/f1/body-weight',
      '/friends/f1/measurements',
    ]);
  });
});
