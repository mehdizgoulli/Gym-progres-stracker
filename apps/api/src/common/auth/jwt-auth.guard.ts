import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { UnauthorizedError } from '../errors/domain-errors.js';

import { AccessTokenService } from './access-token.service.js';
import type { AuthenticatedRequest } from './auth-user.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';

const BEARER_TOKEN = /^Bearer ([\w.-]+)$/i;

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly accessTokens: AccessTokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic === true) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = BEARER_TOKEN.exec(request.headers.authorization ?? '')?.[1];
    const userId = token === undefined ? null : await this.accessTokens.verify(token);
    if (userId === null) throw new UnauthorizedError();

    request.user = { id: userId };
    return true;
  }
}
