export interface FieldError {
  path: string;
  message: string;
}

/** Base class for errors thrown by services; mapped to problem+json by the global filter. */
export abstract class DomainError extends Error {
  abstract readonly status: number;
  abstract readonly title: string;
}

export class NotFoundError extends DomainError {
  readonly status = 404;
  readonly title = 'Not Found';

  constructor(resource: string) {
    super(`${resource} not found`);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends DomainError {
  readonly status = 409;
  readonly title = 'Conflict';

  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class ForbiddenError extends DomainError {
  readonly status = 403;
  readonly title = 'Forbidden';

  constructor(message = 'You are not allowed to perform this action') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export class ValidationError extends DomainError {
  readonly status = 400;
  readonly title = 'Validation Failed';

  constructor(readonly errors: readonly FieldError[]) {
    super('The request is invalid');
    this.name = 'ValidationError';
  }
}
