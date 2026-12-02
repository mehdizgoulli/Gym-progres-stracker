import type { AuthSession, ChangePasswordInput, LoginInput, RegisterInput } from '@gym/shared';
import { Injectable } from '@nestjs/common';
import { v7 as uuidv7 } from 'uuid';

import {
  ACCESS_TOKEN_TTL_SECONDS,
  AccessTokenService,
} from '../../common/auth/access-token.service.js';
import { generateOpaqueToken, sha256Hex } from '../../common/crypto/opaque-token.js';
import {
  ConflictError,
  TooManyAttemptsError,
  UnauthorizedError,
  ValidationError,
} from '../../common/errors/domain-errors.js';
import { UsersService } from '../users/users.service.js';

import { AuthRepository } from './auth.repository.js';
import { LOGIN_FAILURE_WINDOW_MS, loginRetryAfterSeconds } from './login-backoff.js';
import { PasswordHasher } from './password-hasher.js';

export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

/** Where a request came from, for the audit trail. */
export interface ClientInfo {
  ip: string;
  userAgent: string | null;
}

export interface IssuedSession {
  session: AuthSession;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly repo: AuthRepository,
    private readonly users: UsersService,
    private readonly hasher: PasswordHasher,
    private readonly accessTokens: AccessTokenService,
  ) {}

  async register(input: RegisterInput, client: ClientInfo): Promise<IssuedSession> {
    const now = new Date();
    const codeHash = sha256Hex(input.inviteCode);
    // Checked before hashing so outsiders cannot burn CPU without a valid code.
    if (!(await this.repo.isInviteUsable(codeHash, now))) throw invalidInvite();

    const passwordHash = await this.hasher.hash(input.password);
    const result = await this.repo.register(input, passwordHash, codeHash, now);
    if (result.status === 'invalid_invite') throw invalidInvite();
    if (result.status === 'email_taken') {
      throw new ConflictError('An account with this email already exists');
    }

    await this.repo.recordEvent({ type: 'REGISTERED', userId: result.userId, ...client });
    return this.startSession(result.userId);
  }

  async login(input: LoginInput, client: ClientInfo): Promise<IssuedSession> {
    const emailHash = sha256Hex(input.email);
    await this.assertLoginAllowed(emailHash);

    const user = await this.repo.findCredentialsByEmail(input.email);
    const valid = await this.hasher.verify(user?.passwordHash ?? null, input.password);
    if (!user || !valid) {
      await this.repo.recordEvent({ type: 'LOGIN_FAILED', userId: user?.id, emailHash, ...client });
      throw new UnauthorizedError('Invalid email or password');
    }

    await this.repo.recordEvent({ type: 'LOGIN_SUCCEEDED', userId: user.id, emailHash, ...client });
    return this.startSession(user.id);
  }

  async refresh(refreshToken: string | undefined, client: ClientInfo): Promise<IssuedSession> {
    const now = new Date();
    const current =
      refreshToken === undefined ? null : await this.repo.findRefreshToken(sha256Hex(refreshToken));
    if (!current || current.expiresAt <= now) throw sessionExpired();

    const next = this.newRefreshToken(current.familyId, now);
    const rotated =
      current.revokedAt === null && (await this.repo.rotateRefreshToken(current, next.row, now));
    if (!rotated) {
      // A used token came back: either the thief or the victim holds it, so end the session.
      const stillActive = await this.repo.revokeFamily(current.familyId, now);
      // Zero means the family was already ended by logout or a password change: not an attack.
      if (stillActive > 0) {
        await this.repo.recordEvent({ type: 'REFRESH_REUSE', userId: current.userId, ...client });
      }
      throw sessionExpired();
    }
    return this.buildSession(current.userId, next.token);
  }

  async logout(refreshToken: string | undefined, client: ClientInfo): Promise<void> {
    if (refreshToken === undefined) return;
    const current = await this.repo.findRefreshToken(sha256Hex(refreshToken));
    if (!current) return;
    const ended = await this.repo.revokeFamily(current.familyId, new Date());
    if (ended > 0) {
      await this.repo.recordEvent({ type: 'LOGOUT', userId: current.userId, ...client });
    }
  }

  async logoutAll(userId: string, client: ClientInfo): Promise<void> {
    await this.assertAccountExists(userId);
    await this.repo.revokeAllForUser(userId, new Date());
    await this.repo.recordEvent({ type: 'LOGOUT_ALL', userId, ...client });
  }

  /** Ends every session, then starts a fresh one for the device that made the change. */
  async changePassword(
    userId: string,
    input: ChangePasswordInput,
    client: ClientInfo,
  ): Promise<IssuedSession> {
    const user = await this.assertAccountExists(userId);
    if (!(await this.hasher.verify(user.passwordHash, input.currentPassword))) {
      throw new ValidationError([
        { path: 'currentPassword', message: 'Current password is incorrect' },
      ]);
    }
    const passwordHash = await this.hasher.hash(input.newPassword);
    await this.repo.changePassword(userId, passwordHash, new Date());
    await this.repo.recordEvent({ type: 'PASSWORD_CHANGED', userId, ...client });
    return this.startSession(userId);
  }

  private async assertLoginAllowed(emailHash: string): Promise<void> {
    const now = new Date();
    const since = new Date(now.getTime() - LOGIN_FAILURE_WINDOW_MS);
    const failures = await this.repo.findRecentLoginFailures(emailHash, since);
    const retryAfter = loginRetryAfterSeconds(failures.count, failures.lastFailureAt, now);
    if (retryAfter > 0) throw new TooManyAttemptsError(retryAfter);
  }

  private async assertAccountExists(userId: string) {
    const user = await this.repo.findCredentialsById(userId);
    if (!user) throw new UnauthorizedError();
    return user;
  }

  private async startSession(userId: string): Promise<IssuedSession> {
    const now = new Date();
    const { token, row } = this.newRefreshToken(uuidv7(), now);
    await this.repo.createRefreshToken(userId, row, now);
    return this.buildSession(userId, token);
  }

  private async buildSession(userId: string, refreshToken: string): Promise<IssuedSession> {
    const [accessToken, user] = await Promise.all([
      this.accessTokens.sign(userId),
      this.users.getProfile(userId),
    ]);
    return {
      session: { accessToken, expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS, user },
      refreshToken,
    };
  }

  private newRefreshToken(familyId: string, now: Date) {
    const { token, hash } = generateOpaqueToken();
    const expiresAt = new Date(now.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000);
    return { token, row: { tokenHash: hash, familyId, expiresAt } };
  }
}

function invalidInvite(): ValidationError {
  return new ValidationError([
    { path: 'inviteCode', message: 'This invite code is invalid or has expired' },
  ]);
}

function sessionExpired(): UnauthorizedError {
  return new UnauthorizedError('Session expired, please log in again');
}
