import { userProfileSchema } from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { registerUser } from '../factories/auth.factory.js';
import { createTestApp, resetState } from '../support/test-app.js';

describe('Users (integration)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetState(app);
  });

  afterAll(async () => {
    await app.close();
  });

  const getMe = (token: string) =>
    request(app.getHttpServer()).get('/api/v1/users/me').set('Authorization', `Bearer ${token}`);
  const patchMe = (token: string, body: object) =>
    request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  it('requires authentication', async () => {
    await request(app.getHttpServer()).get('/api/v1/users/me').expect(401);
    await request(app.getHttpServer()).patch('/api/v1/users/me').send({}).expect(401);
  });

  it('updates only the given fields and can clear optional ones', async () => {
    const { session } = await registerUser(app);
    const changes = {
      displayName: 'Sam',
      sex: 'FEMALE',
      birthDate: '1995-03-31',
      heightCm: 168.5,
      timezone: 'Europe/Berlin',
      unitSystem: 'IMPERIAL',
    };
    const updated = await patchMe(session.accessToken, changes).expect(200);
    expect(userProfileSchema.parse(updated.body)).toEqual({ ...session.user, ...changes });

    await patchMe(session.accessToken, { heightCm: null }).expect(200);
    const after = await getMe(session.accessToken).expect(200);
    expect(after.body).toEqual({ ...session.user, ...changes, heightCm: null });
  });

  it.each([
    { heightCm: -1 },
    { heightCm: 9999 },
    { heightCm: '180' },
    { birthDate: '2999-01-01' },
    { sex: 'X' },
    { timezone: 'Nowhere/City' },
    { displayName: 'x'.repeat(51) },
  ])('rejects %j', async (body) => {
    const { session } = await registerUser(app);
    await patchMe(session.accessToken, body).expect(400);
  });

  it("cannot modify another user's profile or protected fields through the body", async () => {
    const alice = await registerUser(app);
    const bob = await registerUser(app);

    await patchMe(alice.session.accessToken, {
      id: bob.session.user.id,
      userId: bob.session.user.id,
      email: 'hijacked@example.com',
      passwordHash: 'x',
      displayName: 'Changed',
    }).expect(200);

    const bobAfter = await getMe(bob.session.accessToken).expect(200);
    expect(bobAfter.body).toEqual(bob.session.user);
    const aliceAfter = await getMe(alice.session.accessToken).expect(200);
    expect(aliceAfter.body).toEqual({ ...alice.session.user, displayName: 'Changed' });
  });
});
