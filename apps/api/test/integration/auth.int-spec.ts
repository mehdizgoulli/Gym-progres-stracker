import { authSessionSchema, problemDetailsSchema } from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { SignJWT } from 'jose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { PrismaService } from '../../src/prisma/prisma.service.js';
import {
  TEST_PASSWORD,
  createInvite,
  refreshCookie,
  refreshSetCookie,
  registerUser,
  registrationBody,
} from '../factories/auth.factory.js';
import { TEST_JWT_SECRET, TEST_ORIGIN, createTestApp, resetState } from '../support/test-app.js';

const NEW_PASSWORD = 'a brand new passphrase';

describe('Auth (integration)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetState(app);
  });

  afterAll(async () => {
    await app.close();
  });

  const post = (path: string) => request(app.getHttpServer()).post(`/api/v1/auth/${path}`);
  const login = (email: string, password = TEST_PASSWORD) =>
    post('login').send({ email, password });
  const refresh = (cookie: string) =>
    post('refresh').set('Origin', TEST_ORIGIN).set('Cookie', cookie);
  const getMe = (token: string) =>
    request(app.getHttpServer()).get('/api/v1/users/me').set('Authorization', `Bearer ${token}`);
  const eventCount = (type: 'REFRESH_REUSE' | 'LOGIN_FAILED' | 'LOGOUT' | 'REGISTERED') =>
    prisma.authEvent.count({ where: { type } });

  describe('register', () => {
    it('creates an account and returns a working session without leaking the hash', async () => {
      const body = registrationBody(await createInvite(app), { email: 'New@Example.com' });
      const res = await post('register').send(body).expect(201);

      const session = authSessionSchema.parse(res.body);
      expect(session.user).toMatchObject({ email: 'new@example.com', timezone: 'Africa/Tunis' });
      expect(res.text).not.toMatch(/hash|argon2/i);
      expect(res.headers['cache-control']).toBe('no-store');
      await getMe(session.accessToken).expect(200);
      expect(await eventCount('REGISTERED')).toBe(1);
    });

    it('stores the password with Argon2id and the refresh token only as a hash', async () => {
      const { cookie } = await registerUser(app);
      const user = await prisma.user.findFirstOrThrow();
      const token = await prisma.refreshToken.findFirstOrThrow();
      expect(user.passwordHash).toMatch(/^\$argon2id\$/);
      expect(cookie).not.toContain(token.tokenHash);
      expect(token.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('rejects an unknown invite code', async () => {
      const res = await post('register').send(registrationBody('nope')).expect(400);
      expect(problemDetailsSchema.parse(res.body).errors?.[0]?.path).toBe('inviteCode');
    });

    it('rejects an expired invite code', async () => {
      const code = await createInvite(app, new Date(Date.now() - 1000));
      await post('register').send(registrationBody(code)).expect(400);
    });

    it('accepts an invite code only once, even for simultaneous signups', async () => {
      const code = await createInvite(app);
      const responses = await Promise.all(
        [1, 2, 3].map(() => post('register').send(registrationBody(code))),
      );
      expect(responses.map((res) => res.status).sort()).toEqual([201, 400, 400]);
      expect(await prisma.user.count()).toBe(1);
    });

    it('keeps an invite used after its user is deleted', async () => {
      const code = await createInvite(app);
      await post('register').send(registrationBody(code)).expect(201);
      await prisma.user.deleteMany();
      await post('register').send(registrationBody(code)).expect(400);
    });

    it('rejects a duplicate email and keeps the invite usable', async () => {
      const { session } = await registerUser(app);
      const code = await createInvite(app);
      const duplicate = registrationBody(code, { email: session.user.email.toUpperCase() });
      await post('register').send(duplicate).expect(409);
      await post('register').send(registrationBody(code)).expect(201);
    });

    it('rejects invalid fields', async () => {
      const body = registrationBody('x', { email: 'nope', password: 'short', displayName: '' });
      const res = await post('register').send(body).expect(400);
      const paths = problemDetailsSchema.parse(res.body).errors?.map((error) => error.path);
      expect(paths).toEqual(expect.arrayContaining(['email', 'password', 'displayName']));
    });
  });

  describe('login', () => {
    it('returns a session and a locked-down refresh cookie', async () => {
      const { session } = await registerUser(app);
      const res = await login(session.user.email).expect(200);
      authSessionSchema.parse(res.body);

      const cookie = refreshSetCookie(res);
      for (const attribute of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/api/v1/auth']) {
        expect(cookie).toContain(attribute);
      }
      expect(res.text).not.toContain(refreshCookie(res).split('=')[1]);
    });

    it('answers identically for a wrong password and an unknown email', async () => {
      const { session } = await registerUser(app);
      const wrong = await login(session.user.email, 'wrong password').expect(401);
      const unknown = await login('nobody@example.com').expect(401);
      const comparable = (body: unknown) => ({
        ...problemDetailsSchema.parse(body),
        requestId: null,
      });
      expect(comparable(wrong.body)).toEqual(comparable(unknown.body));
      expect(await eventCount('LOGIN_FAILED')).toBe(2);
    });

    it.each(['known', 'unknown'])('delays a %s account after five failures', async (kind) => {
      const { session } = await registerUser(app);
      const email = kind === 'known' ? session.user.email : 'nobody@example.com';
      for (let attempt = 0; attempt < 5; attempt += 1) {
        await login(email, 'wrong password').expect(401);
      }
      const res = await login(email).expect(429);
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
    });

    it('lets the user in once the delay has passed', async () => {
      const { session } = await registerUser(app);
      const { email } = session.user;
      for (let attempt = 0; attempt < 5; attempt += 1) await login(email, 'wrong password');
      await prisma.authEvent.updateMany({ data: { createdAt: new Date(Date.now() - 61_000) } });
      await login(email).expect(200);
    });

    it('rate limits by IP across accounts', async () => {
      const statuses: number[] = [];
      for (let attempt = 0; attempt < 11; attempt += 1) {
        statuses.push((await login(`user-${attempt}@example.org`)).status);
      }
      expect(statuses.slice(0, 10)).toEqual(Array(10).fill(401));
      expect(statuses[10]).toBe(429);
    });
  });

  describe('access token', () => {
    const forge = (claims: { issuer?: string; secret?: string; expiresAt?: number }, sub: string) =>
      new SignJWT()
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(sub)
        .setJti('test')
        .setIssuer(claims.issuer ?? 'gym-tracker-api')
        .setAudience('gym-tracker-web')
        .setExpirationTime(claims.expiresAt ?? Math.floor(Date.now() / 1000) + 60)
        .sign(new TextEncoder().encode(claims.secret ?? TEST_JWT_SECRET));

    it('rejects expired, foreign and unsigned tokens', async () => {
      const { session } = await registerUser(app);
      const { id } = session.user;
      await getMe(await forge({}, id)).expect(200);

      await getMe(await forge({ expiresAt: Math.floor(Date.now() / 1000) - 1 }, id)).expect(401);
      await getMe(await forge({ issuer: 'someone-else' }, id)).expect(401);
      await getMe(await forge({ secret: 'x'.repeat(40) }, id)).expect(401);
      const none = Buffer.from('{"alg":"none"}').toString('base64url');
      await getMe(`${none}.${session.accessToken.split('.')[1]}.`).expect(401);
    });

    it('stops working when the account is deleted', async () => {
      const { session } = await registerUser(app);
      await prisma.user.deleteMany();
      await getMe(session.accessToken).expect(401);
    });
  });

  describe('refresh', () => {
    it('rotates the token', async () => {
      const { cookie } = await registerUser(app);
      const first = await refresh(cookie).expect(200);
      expect(refreshCookie(first)).not.toBe(cookie);
      await refresh(refreshCookie(first)).expect(200);
    });

    it('revokes the whole family when a used token is replayed', async () => {
      const { cookie: stolen } = await registerUser(app);
      const current = refreshCookie(await refresh(stolen).expect(200));

      await refresh(stolen).expect(401);
      await refresh(current).expect(401);
      expect(await eventCount('REFRESH_REUSE')).toBe(1);
    });

    it('does not affect other sessions of the same user on reuse', async () => {
      const { session, cookie } = await registerUser(app);
      const otherDevice = refreshCookie(await login(session.user.email).expect(200));
      await refresh(cookie).expect(200);
      await refresh(cookie).expect(401);
      await refresh(otherDevice).expect(200);
    });

    it('lets only one of several simultaneous refreshes win', async () => {
      const { cookie } = await registerUser(app);
      const statuses = (await Promise.all([refresh(cookie), refresh(cookie)])).map((r) => r.status);
      expect(statuses.sort()).toEqual([200, 401]);
    });

    it('rejects expired, unknown and missing tokens', async () => {
      const { cookie } = await registerUser(app);
      await prisma.refreshToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      await refresh(cookie).expect(401);
      await refresh('refresh_token=unknown').expect(401);
      await post('refresh').set('Origin', TEST_ORIGIN).expect(401);
    });

    it('rejects a foreign or missing Origin without consuming the token', async () => {
      const { cookie } = await registerUser(app);
      await post('refresh').set('Cookie', cookie).expect(403);
      await post('refresh')
        .set('Cookie', cookie)
        .set('Origin', 'https://evil.example.com')
        .expect(403);
      await refresh(cookie).expect(200);
    });
  });

  describe('logout', () => {
    it('ends the session, clears the cookie and is not reported as token theft', async () => {
      const { cookie } = await registerUser(app);
      const res = await post('logout').set('Origin', TEST_ORIGIN).set('Cookie', cookie).expect(204);
      expect(refreshSetCookie(res)).toMatch(/^refresh_token=;/);
      await refresh(cookie).expect(401);
      expect(await eventCount('LOGOUT')).toBe(1);
      expect(await eventCount('REFRESH_REUSE')).toBe(0);
    });

    it('succeeds without a session', async () => {
      await post('logout').set('Origin', TEST_ORIGIN).expect(204);
    });

    it('logout-all ends every session of this user and of nobody else', async () => {
      const alice = await registerUser(app);
      const bob = await registerUser(app);
      const otherDevice = refreshCookie(await login(alice.session.user.email).expect(200));

      await post('logout-all').expect(401);
      await post('logout-all')
        .set('Authorization', `Bearer ${alice.session.accessToken}`)
        .expect(204);

      await refresh(alice.cookie).expect(401);
      await refresh(otherDevice).expect(401);
      await refresh(bob.cookie).expect(200);
    });
  });

  describe('change-password', () => {
    const changePassword = (token: string, body: object) =>
      post('change-password').set('Authorization', `Bearer ${token}`).send(body);

    it('changes it, ends other sessions and keeps this device logged in', async () => {
      const { session, cookie } = await registerUser(app);
      const res = await changePassword(session.accessToken, {
        currentPassword: TEST_PASSWORD,
        newPassword: NEW_PASSWORD,
      }).expect(200);

      await refresh(cookie).expect(401);
      await refresh(refreshCookie(res)).expect(200);
      await login(session.user.email).expect(401);
      await login(session.user.email, NEW_PASSWORD).expect(200);
    });

    it('rejects a wrong current password, a weak new one, and anonymous callers', async () => {
      const { session, cookie } = await registerUser(app);
      const wrong = { currentPassword: 'not my password', newPassword: NEW_PASSWORD };
      const res = await changePassword(session.accessToken, wrong).expect(400);
      expect(problemDetailsSchema.parse(res.body).errors?.[0]?.path).toBe('currentPassword');

      const weak = { currentPassword: TEST_PASSWORD, newPassword: 'password1234' };
      await changePassword(session.accessToken, weak).expect(400);
      await post('change-password').send(wrong).expect(401);
      await refresh(cookie).expect(200);
    });
  });
});
