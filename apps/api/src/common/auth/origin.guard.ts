import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { AppConfig } from '../../config/app-config.js';
import { ForbiddenError } from '../errors/domain-errors.js';

/**
 * CSRF defense for cookie-authenticated routes, on top of SameSite=Strict. Browsers always send
 * Origin on POST, so a missing header is rejected too.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly config: AppConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const { origin } = context.switchToHttp().getRequest<FastifyRequest>().headers;
    if (origin === undefined || !this.config.get('CORS_ORIGINS').includes(origin)) {
      throw new ForbiddenError('Origin not allowed');
    }
    return true;
  }
}
