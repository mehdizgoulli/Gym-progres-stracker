import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AccessTokenService } from '../../common/auth/access-token.service.js';
import {
  ConflictError,
  TooManyAttemptsError,
  UnauthorizedError,
  ValidationError,
} from '../../common/errors/domain-errors.js';
import type { UsersService } from '../users/users.service.js';

import type { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import type { PasswordHasher } from './password-hasher.js';

const client = { ip: '127.0.0.1', userAgent: null };
const profile = { id: 'user-1' };
const registration = {
  inviteCode: 'code',
  email: 'a@example.com',
  displayName: 'A',
  password: 'correct horse battery',
  timezone: 'UTC',
};

function setup() {
  const repo = {
    isInviteUsable: vi.fn().mockResolvedValue(true),
    register: vi.fn().mockResolvedValue({ status: 'created', userId: 'user-1' }),
    findCredentialsByEmail: vi.fn().mockResolvedValue({ id: 'user-1', passwordHash: 'hash' }),
    findCredentialsById: vi.fn().mockResolvedValue({ id: 'user-1', passwordHash: 'hash' }),
    findRecentLoginFailures: vi.fn().mockResolvedValue({ count: 0, lastFailureAt: null }),
    createRefreshToken: vi.fn(),
    findRefreshToken: vi.fn(),
    rotateRefreshToken: vi.fn().mockResolvedValue(true),
    revokeFamily: vi.fn().mockResolvedValue(1),
    revokeAllForUser: vi.fn(),
    changePassword: vi.fn(),
    recordEvent: vi.fn(),
  };
  const hasher = {
    hash: vi.fn().mockResolvedValue('new-hash'),
    verify: vi.fn().mockResolvedValue(true),
  };
  const service = new AuthService(
    repo as unknown as AuthRepository,
    { getProfile: vi.fn().mockResolvedValue(profile) } as unknown as UsersService,
    hasher as unknown as PasswordHasher,
    { sign: vi.fn().mockResolvedValue('jwt') } as unknown as AccessTokenService,
  );
  return { repo, hasher, service };
}

const storedToken = (overrides: object = {}) => ({
  id: 'token-1',
  userId: 'user-1',
  familyId: 'family-1',
  expiresAt: new Date(Date.now() + 60_000),
  revokedAt: null,
  ...overrides,
});

describe('AuthService', () => {
  let ctx: ReturnType<typeof setup>;

  beforeEach(() => {
    ctx = setup();
  });

  it('does not hash a password for an invalid invite', async () => {
    ctx.repo.isInviteUsable.mockResolvedValue(false);
    await expect(ctx.service.register(registration, client)).rejects.toThrow(ValidationError);
    expect(ctx.hasher.hash).not.toHaveBeenCalled();
  });

  it.each([
    ['invalid_invite', ValidationError],
    ['email_taken', ConflictError],
  ])('maps registration result %s to an error', async (status, error) => {
    ctx.repo.register.mockResolvedValue({ status });
    await expect(ctx.service.register(registration, client)).rejects.toThrow(error);
  });

  it('starts a session after registering', async () => {
    const issued = await ctx.service.register(registration, client);
    expect(issued.session).toEqual({ accessToken: 'jwt', expiresInSeconds: 900, user: profile });
    expect(ctx.repo.createRefreshToken).toHaveBeenCalledOnce();
  });

  it('still runs a password verification when the email is unknown', async () => {
    ctx.repo.findCredentialsByEmail.mockResolvedValue(null);
    ctx.hasher.verify.mockResolvedValue(false);
    await expect(ctx.service.login(registration, client)).rejects.toThrow(UnauthorizedError);
    expect(ctx.hasher.verify).toHaveBeenCalledWith(null, registration.password);
  });

  it('refuses to check the password while the account is delayed', async () => {
    ctx.repo.findRecentLoginFailures.mockResolvedValue({ count: 9, lastFailureAt: new Date() });
    await expect(ctx.service.login(registration, client)).rejects.toThrow(TooManyAttemptsError);
    expect(ctx.hasher.verify).not.toHaveBeenCalled();
  });

  it('keeps the family when rotating', async () => {
    ctx.repo.findRefreshToken.mockResolvedValue(storedToken());
    await ctx.service.refresh('token', client);
    expect(ctx.repo.rotateRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'token-1' }),
      expect.objectContaining({ familyId: 'family-1' }),
      expect.any(Date),
    );
  });

  it.each([
    ['a revoked token', storedToken({ revokedAt: new Date() }), true],
    ['a token another request just used', storedToken(), false],
  ])('treats %s as reuse', async (_name, token, rotates) => {
    ctx.repo.findRefreshToken.mockResolvedValue(token);
    ctx.repo.rotateRefreshToken.mockResolvedValue(rotates);
    await expect(ctx.service.refresh('token', client)).rejects.toThrow(UnauthorizedError);
    expect(ctx.repo.revokeFamily).toHaveBeenCalledWith('family-1', expect.any(Date));
    expect(ctx.repo.recordEvent).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'REFRESH_REUSE' }),
    );
  });

  it('ignores logout for an unknown token', async () => {
    ctx.repo.findRefreshToken.mockResolvedValue(null);
    await ctx.service.logout('token', client);
    expect(ctx.repo.revokeFamily).not.toHaveBeenCalled();
  });

  it('logs out the current family', async () => {
    ctx.repo.findRefreshToken.mockResolvedValue(storedToken());
    await ctx.service.logout('token', client);
    expect(ctx.repo.revokeFamily).toHaveBeenCalledWith('family-1', expect.any(Date));
  });

  it('logs out every session of the given user', async () => {
    await ctx.service.logoutAll('user-1', client);
    expect(ctx.repo.revokeAllForUser).toHaveBeenCalledWith('user-1', expect.any(Date));
  });

  it('does not change the password when the current one is wrong', async () => {
    ctx.hasher.verify.mockResolvedValue(false);
    const input = { currentPassword: 'wrong', newPassword: 'a brand new passphrase' };
    await expect(ctx.service.changePassword('user-1', input, client)).rejects.toThrow(
      ValidationError,
    );
    expect(ctx.repo.changePassword).not.toHaveBeenCalled();
  });
});
