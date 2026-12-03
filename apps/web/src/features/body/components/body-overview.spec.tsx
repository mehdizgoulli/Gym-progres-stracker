// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster } from '@/components/ui/toaster';
import { ApiError } from '@/lib/api/api-error';

import {
  deleteMetric,
  fetchLatestMetrics,
  fetchMetricTrend,
  fetchMetrics,
  saveBodyMetrics,
} from '../api';

import { BodyOverview } from './body-overview';

vi.mock('../api');
// jsdom has no layout, so the drawing is checked in the browser tests instead.
vi.mock('next/dynamic', () => ({ default: () => () => <div data-testid="plot" /> }));

const weight = { id: 'm1', type: 'BODY_WEIGHT', date: '2026-11-30', value: 80.5 } as const;

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <BodyOverview />
      <Toaster />
    </QueryClientProvider>,
  );
}
const weightInput = () => screen.getByLabelText<HTMLInputElement>('Body weight (kg)');
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }));

describe('BodyOverview', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(fetchLatestMetrics).mockResolvedValue([weight]);
    vi.mocked(fetchMetrics).mockResolvedValue({ items: [weight], nextCursor: null });
    vi.mocked(fetchMetricTrend).mockResolvedValue([
      { date: '2026-11-23', value: 81, average: 81 },
      { date: '2026-11-30', value: 80.5, average: 80.5 },
    ]);
    vi.mocked(saveBodyMetrics).mockResolvedValue([weight]);
  });
  afterEach(cleanup);

  it('saves the filled fields, confirms, and is ready for the next entry', async () => {
    renderPage();
    await waitFor(() => {
      expect(weightInput().placeholder).toBe('80.5');
    });
    await userEvent.type(weightInput(), '80,2');
    await userEvent.type(screen.getByLabelText('Waist (cm)'), '82');
    await save();

    await screen.findByText(/^Saved for/);
    expect(vi.mocked(saveBodyMetrics).mock.calls[0]?.[0].metrics).toEqual([
      { type: 'BODY_WEIGHT', value: 80.2 },
      { type: 'WAIST', value: 82 },
    ]);
    expect(weightInput().value).toBe('');
    expect(vi.mocked(fetchMetricTrend).mock.calls.length).toBeGreaterThan(1);
  });

  it('explains wrong and missing values without saving', async () => {
    renderPage();
    await save();
    await screen.findByText('Enter at least one value');
    await userEvent.type(weightInput(), '805');
    await save();
    await screen.findByText('Enter a weight from 25 to 350 kg');
    expect(saveBodyMetrics).not.toHaveBeenCalled();
  });

  it('keeps what was typed when saving fails', async () => {
    const errors = [{ path: 'date', message: 'The date cannot be in the future' }];
    vi.mocked(saveBodyMetrics).mockRejectedValue(
      new ApiError({ type: 'about:blank', title: 'x', status: 400, errors }),
    );
    renderPage();
    await userEvent.type(weightInput(), '80');
    await save();
    await screen.findByText('The date cannot be in the future');
    expect(weightInput().value).toBe('80');
  });

  it('never shows the numbers of one measurement under the name of another', async () => {
    renderPage();
    await screen.findByText(/^80.5 kg on/);
    vi.mocked(fetchMetricTrend).mockReturnValue(new Promise(() => undefined));
    await userEvent.selectOptions(screen.getByLabelText('Measurement'), 'Waist');
    expect(screen.queryByText(/^80.5 kg on/)).toBeNull();
    expect(screen.queryByRole('region', { name: 'Waist' })).toBeNull();
  });

  it('deletes a value, and can put it back', async () => {
    renderPage();
    const history = screen.getByRole('region', { name: 'Logged values' });
    const remove = await within(history).findByRole('button', { name: /^Delete 80.5 kg/ });
    await userEvent.click(remove);
    expect(deleteMetric).toHaveBeenCalledWith('m1');
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(saveBodyMetrics).toHaveBeenCalledWith({
      date: '2026-11-30',
      metrics: [{ type: 'BODY_WEIGHT', value: 80.5 }],
    });
  });
});
