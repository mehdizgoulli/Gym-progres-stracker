import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/api-error';

import { applyApiError } from './form-errors';

const problem = { type: 'about:blank', title: 'Error', status: 400 };

describe('applyApiError', () => {
  it('maps known field errors onto the form', () => {
    const setError = vi.fn();
    const errors = [{ path: 'email', message: 'Taken' }];
    applyApiError(new ApiError({ ...problem, errors }), ['email'], setError);
    expect(setError.mock.calls).toEqual([['email', { message: 'Taken' }]]);
  });

  it('falls back to a form error for unknown fields', () => {
    const setError = vi.fn();
    const errors = [{ path: 'other', message: 'Bad' }];
    applyApiError(new ApiError({ ...problem, detail: 'Invalid', errors }), ['email'], setError);
    expect(setError.mock.calls).toEqual([['root', { message: 'Invalid' }]]);
  });

  it('shows a generic message for network and server errors', () => {
    for (const error of [new TypeError('fetch'), new ApiError({ ...problem, status: 500 })]) {
      const setError = vi.fn();
      applyApiError(error, [], setError);
      expect(setError).toHaveBeenCalledWith('root', {
        message: expect.stringContaining('went wrong') as string,
      });
    }
  });
});
