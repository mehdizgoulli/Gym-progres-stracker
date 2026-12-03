import { ApiError } from './api-error';

/** One retry, except for 4xx responses: asking again will not change those. */
export function retryUnlessClientError(failures: number, error: unknown): boolean {
  return failures < 1 && !(error instanceof ApiError && error.status < 500);
}

/** 400 covers an id from the URL that is not even a valid id. */
export function isMissing(error: unknown): boolean {
  return error instanceof ApiError && [400, 404].includes(error.status);
}
