import { authSessionSchema } from '@gym/shared';
import type { AuthSession } from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import type { Response } from 'supertest';

import { generateOpaqueToken } from '../../src/common/crypto/opaque-token.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
export const TEST_PASSWORD = 'correct horse battery';

let sequence = 0;

export async function createInvite(
  app: NestFastifyApplication,
  expiresAt = new Date(Date.now() + DAY_MS),
): Promise<string> {
  const { token, hash } = generateOpaqueToken();
  await app.get(PrismaService).inviteCode.create({ data: { codeHash: hash, expiresAt } });
  return token;
}

export function registrationBody(inviteCode: string, overrides: Record<string, unknown> = {}) {
  sequence += 1;
  return {
    inviteCode,
    email: `user${sequence}@example.com`,
    displayName: `User ${sequence}`,
    password: TEST_PASSWORD,
    timezone: 'Africa/Tunis',
    ...overrides,
  };
}

export interface RegisteredUser {
  session: AuthSession;
  cookie: string;
}

/** Registers through the real endpoint. */
export async function registerUser(app: NestFastifyApplication): Promise<RegisteredUser> {
  const body = registrationBody(await createInvite(app));
  const res = await request(app.getHttpServer()).post('/api/v1/auth/register').send(body);
  if (res.status !== 201) throw new Error(`Registration failed: ${res.status} ${res.text}`);
  return { session: authSessionSchema.parse(res.body), cookie: refreshCookie(res) };
}

/** The raw Set-Cookie header of the refresh cookie, attributes included. */
export function refreshSetCookie(res: Response): string {
  const header = res.headers['set-cookie'] as unknown as string[] | string | undefined;
  const cookie = [header ?? []].flat().find((value) => value.startsWith('refresh_token='));
  if (cookie === undefined) throw new Error('No refresh cookie in the response');
  return cookie;
}

/** `name=value`, ready to be sent back in a Cookie header. */
export function refreshCookie(res: Response): string {
  return refreshSetCookie(res).split(';', 1)[0] ?? '';
}
