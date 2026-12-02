import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppConfig } from '../../config/app-config.js';
import { parseEnv } from '../../config/env.schema.js';

import { ACCESS_TOKEN_TTL_SECONDS, AccessTokenService } from './access-token.service.js';

const USER_ID = '01936f0e-8c2b-7a3e-9c4d-5e6f7a8b9c0d';

function serviceWithSecret(secret: string) {
  return new AccessTokenService(
    new AppConfig(
      parseEnv({
        DATABASE_URL: 'postgresql://u:p@localhost/db',
        CORS_ORIGINS: 'http://localhost:3000',
        JWT_ACCESS_SECRET: secret,
      }),
    ),
  );
}

describe('AccessTokenService', () => {
  const service = serviceWithSecret('a'.repeat(32));

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the user id of a token it signed', async () => {
    await expect(service.verify(await service.sign(USER_ID))).resolves.toBe(USER_ID);
  });

  it('expires after 15 minutes', async () => {
    const token = await service.sign(USER_ID);
    vi.advanceTimersByTime((ACCESS_TOKEN_TTL_SECONDS - 1) * 1000);
    await expect(service.verify(token)).resolves.toBe(USER_ID);
    vi.advanceTimersByTime(1000);
    await expect(service.verify(token)).resolves.toBeNull();
  });

  it('rejects tokens signed with another secret, malformed tokens and non-UUID subjects', async () => {
    const foreign = await serviceWithSecret('b'.repeat(32)).sign(USER_ID);
    await expect(service.verify(foreign)).resolves.toBeNull();
    await expect(service.verify('not.a.jwt')).resolves.toBeNull();
    await expect(service.verify(await service.sign('admin'))).resolves.toBeNull();
  });
});
