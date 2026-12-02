import type { ProblemDetails } from '@gym/shared';

/** Thrown for any non-2xx API response; carries the RFC 7807 body for field-error mapping. */
export class ApiError extends Error {
  constructor(readonly problem: ProblemDetails) {
    super(problem.detail ?? problem.title);
    this.name = 'ApiError';
  }

  get status(): number {
    return this.problem.status;
  }
}
