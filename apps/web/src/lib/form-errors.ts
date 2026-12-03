import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

import { ApiError } from '@/lib/api/api-error';

const GENERIC_MESSAGE = 'Something went wrong. Check your connection and try again.';

export function errorMessage(error: unknown): string {
  return error instanceof ApiError && error.status < 500 ? error.message : GENERIC_MESSAGE;
}

/** Shows API field errors under their inputs and anything else as a form-level error. */
export function applyApiError<T extends FieldValues>(
  error: unknown,
  fields: readonly FieldPath<T>[],
  setError: UseFormSetError<T>,
): void {
  const fieldErrors = error instanceof ApiError ? (error.problem.errors ?? []) : [];
  let shown = false;
  for (const { path, message } of fieldErrors) {
    const field = fields.find((name) => name === path);
    if (field === undefined) continue;
    setError(field, { message });
    shown = true;
  }
  if (!shown) setError('root', { message: errorMessage(error) });
}
