import type { AuthSession, ChangePasswordInput, LoginInput, RegisterInput } from '@gym/shared';
import { changePasswordSchema, loginSchema, registerSchema } from '@gym/shared';
import { Body, Controller, Header, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { OriginGuard } from '../../common/auth/origin.guard.js';
import { Public } from '../../common/auth/public.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import type { ClientInfo, IssuedSession } from './auth.service.js';
import { AuthService } from './auth.service.js';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from './refresh-cookie.js';

const ONE_MINUTE_MS = 60_000;
/** Per IP. Routes that verify or create a password are the brute-force targets. */
const PASSWORD_ROUTE_LIMIT = { default: { ttl: ONE_MINUTE_MS, limit: 10 } };
const REFRESH_ROUTE_LIMIT = { default: { ttl: ONE_MINUTE_MS, limit: 30 } };
const USER_AGENT_MAX_LENGTH = 255;

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Public()
  @Throttle(PASSWORD_ROUTE_LIMIT)
  @Header('cache-control', 'no-store')
  @ApiOperation({ summary: 'Create an account with a single-use invite code' })
  async register(
    @Body(new ZodValidationPipe(registerSchema)) input: RegisterInput,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AuthSession> {
    return deliver(reply, await this.auth.register(input, clientInfo(request)));
  }

  @Post('login')
  @Public()
  @HttpCode(200)
  @Throttle(PASSWORD_ROUTE_LIMIT)
  @Header('cache-control', 'no-store')
  @ApiOperation({ summary: 'Log in; sets the refresh cookie' })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) input: LoginInput,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AuthSession> {
    return deliver(reply, await this.auth.login(input, clientInfo(request)));
  }

  @Post('refresh')
  @Public()
  @UseGuards(OriginGuard)
  @HttpCode(200)
  @Throttle(REFRESH_ROUTE_LIMIT)
  @Header('cache-control', 'no-store')
  @ApiOperation({ summary: 'Rotate the refresh cookie and get a new access token' })
  async refresh(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AuthSession> {
    return deliver(reply, await this.auth.refresh(readRefreshCookie(request), clientInfo(request)));
  }

  // Public because logging out must work after the access token has expired.
  @Post('logout')
  @Public()
  @UseGuards(OriginGuard)
  @HttpCode(204)
  @ApiOperation({ summary: 'End the current session' })
  async logout(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    await this.auth.logout(readRefreshCookie(request), clientInfo(request));
    clearRefreshCookie(reply);
  }

  @Post('logout-all')
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'End every session of the authenticated user' })
  async logoutAll(
    @CurrentUser() user: AuthUser,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    await this.auth.logoutAll(user.id, clientInfo(request));
    clearRefreshCookie(reply);
  }

  @Post('change-password')
  @HttpCode(200)
  @Throttle(PASSWORD_ROUTE_LIMIT)
  @Header('cache-control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change the password and end all other sessions' })
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(changePasswordSchema)) input: ChangePasswordInput,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AuthSession> {
    return deliver(reply, await this.auth.changePassword(user.id, input, clientInfo(request)));
  }
}

function deliver(reply: FastifyReply, issued: IssuedSession): AuthSession {
  setRefreshCookie(reply, issued.refreshToken);
  return issued.session;
}

function clientInfo(request: FastifyRequest): ClientInfo {
  return {
    ip: request.ip,
    userAgent: request.headers['user-agent']?.slice(0, USER_AGENT_MAX_LENGTH) ?? null,
  };
}
