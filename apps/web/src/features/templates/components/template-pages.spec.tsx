// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/api-error';
import { confirmAction } from '@/lib/confirm';

import { deleteTemplate, fetchTemplate, fetchTemplates } from '../api';

import { EditTemplate } from './edit-template';
import { TemplateList } from './template-list';

vi.mock('../api');
vi.mock('@/lib/confirm');
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/features/exercises', () => ({ ExercisePicker: () => null }));

const push = { id: 't1', name: 'Push day', exerciseCount: 1 };
const pull = { id: 't2', name: 'Pull day', exerciseCount: 4 };
const apiError = (status: number, detail?: string) =>
  new ApiError({ type: 'about:blank', title: 'Error', status, detail });

function renderWithQueries(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0, retry: false } } });
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(cleanup);

describe('TemplateList', () => {
  it('explains what to do when there are no templates', async () => {
    vi.mocked(fetchTemplates).mockResolvedValue({ items: [], nextCursor: null });
    renderWithQueries(<TemplateList />);
    await screen.findByText(/No templates yet/);
  });

  it('loads the next page on demand', async () => {
    vi.mocked(fetchTemplates)
      .mockResolvedValueOnce({ items: [push], nextCursor: 't1' })
      .mockResolvedValueOnce({ items: [pull], nextCursor: null });
    renderWithQueries(<TemplateList />);
    await userEvent.click(await screen.findByRole('button', { name: 'Show more' }));

    await screen.findByText('4 exercises');
    expect(screen.getByText('1 exercise')).toBeDefined();
    expect(fetchTemplates).toHaveBeenLastCalledWith('t1', expect.anything());
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
  });

  it('deletes only after confirmation, then refreshes', async () => {
    vi.mocked(fetchTemplates)
      .mockResolvedValueOnce({ items: [push], nextCursor: null })
      .mockResolvedValue({ items: [], nextCursor: null });
    vi.mocked(confirmAction).mockResolvedValueOnce(false).mockResolvedValue(true);
    renderWithQueries(<TemplateList />);
    const remove = await screen.findByRole('button', { name: 'Delete Push day' });

    await userEvent.click(remove);
    expect(confirmAction).toHaveBeenCalledOnce();
    expect(deleteTemplate).not.toHaveBeenCalled();

    await userEvent.click(remove);
    await screen.findByText(/No templates yet/);
    expect(vi.mocked(deleteTemplate).mock.calls[0]?.[0]).toBe('t1');
  });

  it('can retry after an error', async () => {
    vi.mocked(fetchTemplates)
      .mockRejectedValueOnce(apiError(503))
      .mockResolvedValue({ items: [push], nextCursor: null });
    renderWithQueries(<TemplateList />);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    await screen.findByText('Push day');
  });
});

describe('EditTemplate', () => {
  it('opens the editor with the saved values', async () => {
    vi.mocked(fetchTemplate).mockResolvedValue({ id: 't1', name: 'Push day', exercises: [] });
    renderWithQueries(<EditTemplate id="t1" />);
    const name = await screen.findByLabelText<HTMLInputElement>('Template name');
    expect(name.value).toBe('Push day');
  });

  it.each([400, 404])(
    'says the template does not exist on %i, without retrying',
    async (status) => {
      vi.mocked(fetchTemplate).mockRejectedValue(apiError(status));
      renderWithQueries(<EditTemplate id="nope" />);
      await screen.findByText(/does not exist/);
      expect(fetchTemplate).toHaveBeenCalledOnce();
    },
  );

  it('retries server errors once, then offers to try again', async () => {
    vi.mocked(fetchTemplate).mockRejectedValue(apiError(500));
    renderWithQueries(<EditTemplate id="t1" />);
    await screen.findByRole('button', { name: 'Try again' });
    await waitFor(() => {
      expect(fetchTemplate).toHaveBeenCalledTimes(2);
    });
  });
});
