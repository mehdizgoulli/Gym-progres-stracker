import type { ArgumentsHost } from '@nestjs/common';
import { HttpException, HttpStatus, Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Prisma } from '../../generated/prisma/client.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
  ValidationError,
} from '../errors/domain-errors.js';

import { ProblemDetailsFilter } from './problem-details.filter.js';

function run(exception: unknown) {
  const reply = { status: vi.fn(), header: vi.fn(), send: vi.fn() };
  reply.status.mockReturnValue(reply);
  reply.header.mockReturnValue(reply);
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ url: '/api/v1/things/1', id: 'req-123' }),
      getResponse: () => reply,
    }),
  } as unknown as ArgumentsHost;

  new ProblemDetailsFilter().catch(exception, host);

  const [body] = reply.send.mock.calls[0] as [Record<string, unknown>];
  const [contentTypeKey, contentType] = reply.header.mock.calls[0] as [string, string];
  return { status: reply.status.mock.calls[0]?.[0] as number, body, contentTypeKey, contentType };
}

describe('ProblemDetailsFilter', () => {
  beforeEach(() => {
    // 5xx paths log the error on purpose; keep test output clean.
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('responds with application/problem+json and the request id', () => {
    const { contentType, body } = run(new NotFoundError('WorkoutSession'));
    expect(contentType).toBe('application/problem+json');
    expect(body).toMatchObject({ requestId: 'req-123', instance: '/api/v1/things/1' });
  });

  it.each([
    [new NotFoundError('X'), 404],
    [new ConflictError('dup'), 409],
    [new ForbiddenError(), 403],
    [new ServiceUnavailableError('try later'), 503],
    [new HttpException('upstream', HttpStatus.BAD_GATEWAY), 502],
    [new ValidationError([{ path: 'a', message: 'b' }]), 400],
    [new HttpException('nope', HttpStatus.UNAUTHORIZED), 401],
  ])('maps %o to status %i', (exception, expected) => {
    expect(run(exception).status).toBe(expected);
  });

  it('includes field errors for validation failures', () => {
    const { body } = run(new ValidationError([{ path: 'reps', message: 'Too big' }]));
    expect(body.errors).toEqual([{ path: 'reps', message: 'Too big' }]);
  });

  it('maps a Prisma unique violation to 409 without leaking the Prisma message', () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed on users_email',
      {
        code: 'P2002',
        clientVersion: 'test',
      },
    );
    const { status, body } = run(error);
    expect(status).toBe(409);
    expect(JSON.stringify(body)).not.toContain('users_email');
  });

  it('maps an unmapped Prisma error code to 500', () => {
    const error = new Prisma.PrismaClientKnownRequestError('Raw query failed', {
      code: 'P2010',
      clientVersion: 'test',
    });
    expect(run(error).status).toBe(500);
  });

  it('hides details of unexpected errors', () => {
    const { status, body } = run(new Error('connection string postgresql://u:secret@db'));
    expect(status).toBe(500);
    expect(body).toEqual(expect.objectContaining({ title: 'Internal Server Error', status: 500 }));
    expect(JSON.stringify(body)).not.toContain('secret');
  });
});
