// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { confirmAction } from '@/lib/confirm';

import { ConfirmHost } from './confirm-host';

const onAnswer = vi.fn();
const question = { title: 'Delete “Push day”?', description: 'Gone.', confirmLabel: 'Delete' };

describe('confirmAction', () => {
  beforeEach(() => {
    onAnswer.mockReset();
    render(
      <>
        <button type="button" onClick={() => void confirmAction(question).then(onAnswer)}>
          Open
        </button>
        <ConfirmHost />
      </>,
    );
  });
  afterEach(cleanup);
  const open = () => userEvent.click(screen.getByRole('button', { name: 'Open' }));

  it('is true only after agreeing, and gives the focus back', async () => {
    await open();
    screen.getByRole('alertdialog', { name: question.title, description: question.description });
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onAnswer).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open' }));
  });

  it('starts on the harmless button, and Escape means no', async () => {
    await open();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.keyboard('{Escape}');
    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('answers an older question with no when a new one comes', async () => {
    await open();
    void confirmAction({ title: 'Another', confirmLabel: 'Yes' });
    await screen.findByRole('alertdialog', { name: 'Another' });
    expect(onAnswer).toHaveBeenCalledWith(false);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  });
});
