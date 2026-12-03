import type { ProblemDetails } from '@gym/shared';
import { PROBLEM_CONTENT_TYPE } from '@gym/shared';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { Prisma } from '../../generated/prisma/client.js';
import { DomainError, TooManyAttemptsError, ValidationError } from '../errors/domain-errors.js';
import {
  FOREIGN_KEY_VIOLATION,
  RECORD_NOT_FOUND,
  UNIQUE_VIOLATION,
} from '../errors/prisma-errors.js';

const PRISMA_STATUS: Readonly<Record<string, HttpStatus>> = {
  [UNIQUE_VIOLATION]: HttpStatus.CONFLICT,
  [FOREIGN_KEY_VIOLATION]: HttpStatus.CONFLICT,
  [RECORD_NOT_FOUND]: HttpStatus.NOT_FOUND,
};

/**
 * Maps every error to an RFC 7807 problem+json response. Internal details (stack traces,
 * SQL, Prisma messages) are logged with the request id and never sent to the client.
 */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<FastifyRequest>();
    const reply = http.getResponse<FastifyReply>();

    const problem = this.toProblem(exception);
    problem.instance = request.url;
    problem.requestId = request.id;

    if (problem.status >= 500 && !(exception instanceof DomainError)) {
      this.logger.error({ err: exception, requestId: request.id }, 'Unhandled error');
    }

    if (exception instanceof TooManyAttemptsError) {
      void reply.header('retry-after', exception.retryAfterSeconds);
    }

    void reply.status(problem.status).header('content-type', PROBLEM_CONTENT_TYPE).send(problem);
  }

  private toProblem(exception: unknown): ProblemDetails {
    if (exception instanceof ValidationError) {
      return {
        ...base(exception.status, exception.title),
        detail: exception.message,
        errors: [...exception.errors],
      };
    }
    if (exception instanceof DomainError) {
      return { ...base(exception.status, exception.title), detail: exception.message };
    }
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const status = PRISMA_STATUS[exception.code];
      if (status !== undefined) return base(status);
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return status >= 500 ? base(status) : { ...base(status), detail: exception.message };
    }
    return base(HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

function base(status: number, title = defaultTitle(status)): ProblemDetails {
  return { type: 'about:blank', title, status };
}

function defaultTitle(status: number): string {
  const name = HttpStatus[status];
  if (typeof name !== 'string') return 'Error';
  return name
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
