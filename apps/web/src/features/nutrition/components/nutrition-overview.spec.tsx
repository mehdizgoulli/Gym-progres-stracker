// @vitest-environment jsdom
import type { NutritionGoal, NutritionGoalStatus, UserProfile } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster } from '@/components/ui/toaster';
import { saveBodyMetrics } from '@/features/body/api';
import { updateProfile } from '@/features/profile/api';
import { ApiError } from '@/lib/api/api-error';
import { sessionManager } from '@/lib/auth/session';

import { fetchNutritionGoal } from '../api';

import { NutritionOverview } from './nutrition-overview';

vi.mock('../api');
vi.mock('@/features/body/api');
vi.mock('@/features/profile/api');

const newUser: UserProfile = {
  id: '01936f0e-8c2b-7a3e-9c4d-5e6f7a8b9c0d',
  email: 'sam@example.com',
  displayName: 'Sam',
  sex: null,
  birthDate: null,
  heightCm: null,
  timezone: 'Africa/Tunis',
  unitSystem: 'METRIC',
  activityLevel: null,
  goal: null,
};
const completeUser: UserProfile = {
  ...newUser,
  sex: 'MALE',
  birthDate: '1996-12-03',
  heightCm: 180,
  activityLevel: 'MODERATE',
  goal: 'CUT',
};
const goal: NutritionGoal = {
  validFrom: '2026-12-03',
  calories: 2207,
  proteinG: 160,
  fatG: 61,
  carbsG: 255,
  bmrKcal: 1780,
  tdeeKcal: 2759,
  isRaisedToBmr: false,
  weightKg: 80,
  activityLevel: 'MODERATE',
  goal: 'CUT',
};

function renderPage(user: UserProfile, status: NutritionGoalStatus) {
  vi.mocked(fetchNutritionGoal).mockResolvedValue(status);
  sessionManager.start({ accessToken: 't', expiresInSeconds: 900, user });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NutritionOverview />
      <Toaster />
    </QueryClientProvider>,
  );
}

describe('NutritionOverview', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(updateProfile).mockResolvedValue(completeUser);
    vi.mocked(saveBodyMetrics).mockResolvedValue([]);
  });
  afterEach(cleanup);

  it('collects everything that is missing in one form, then shows the targets', async () => {
    renderPage(newUser, {
      goal: null,
      missing: ['SEX', 'BIRTH_DATE', 'HEIGHT', 'ACTIVITY_LEVEL', 'GOAL', 'BODY_WEIGHT'],
    });
    await userEvent.selectOptions(await screen.findByLabelText('Goal'), 'Lose weight');
    await userEvent.selectOptions(screen.getByLabelText('Activity'), 'Exercise 3 to 5 days a week');
    await userEvent.selectOptions(screen.getByLabelText('Sex'), 'Male');
    await userEvent.type(screen.getByLabelText('Birth date'), '1996-12-03');
    await userEvent.type(screen.getByLabelText('Height (cm)'), '180');
    await userEvent.type(screen.getByLabelText('Body weight today (kg)'), '80,5');
    vi.mocked(fetchNutritionGoal).mockResolvedValue({ goal, missing: [] });
    await userEvent.click(screen.getByRole('button', { name: 'Calculate my targets' }));

    await screen.findByText('2,207 kcal');
    expect(vi.mocked(saveBodyMetrics).mock.calls[0]?.[0].metrics).toEqual([
      { type: 'BODY_WEIGHT', value: 80.5 },
    ]);
    expect(vi.mocked(updateProfile).mock.calls[0]?.[0]).toEqual({
      sex: 'MALE',
      birthDate: '1996-12-03',
      heightCm: 180,
      activityLevel: 'MODERATE',
      goal: 'CUT',
    });
    expect(screen.queryByLabelText('Height (cm)')).toBeNull();
  });

  it('asks for every missing answer before saving anything', async () => {
    renderPage(newUser, { goal: null, missing: ['SEX', 'GOAL', 'BODY_WEIGHT'] });
    await userEvent.click(await screen.findByRole('button', { name: 'Calculate my targets' }));
    await screen.findByText('Choose a goal');
    screen.getByText('Enter your weight');
    screen.getByText('Enter your height');
    expect(saveBodyMetrics).not.toHaveBeenCalled();
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('only asks for goal and activity once the rest is known', async () => {
    renderPage(completeUser, { goal, missing: [] });
    await screen.findByText('160 g');
    expect(screen.queryByLabelText('Sex')).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText('Goal'), 'Keep my weight');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Goal saved');
    expect(vi.mocked(updateProfile).mock.calls[0]?.[0].goal).toBe('MAINTAIN');
    expect(saveBodyMetrics).not.toHaveBeenCalled();
  });

  it('does not calculate for minors, and says why', async () => {
    const minor = { ...completeUser, birthDate: '2012-01-01' };
    renderPage(minor, { goal: null, missing: ['ADULT_AGE'] });
    await screen.findByText(/only be calculated for adults/);
  });

  it('shows why saving failed', async () => {
    vi.mocked(updateProfile).mockRejectedValue(
      new ApiError({ type: 'about:blank', title: 'x', status: 500 }),
    );
    renderPage(completeUser, { goal, missing: [] });
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/went wrong/);
    });
  });
});
