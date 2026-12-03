import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';

/** Supertest bound to the API prefix and a user's access token. */
export function apiAs(app: NestFastifyApplication, accessToken: string) {
  const call = (method: 'get' | 'post' | 'put' | 'patch' | 'delete') => (path: string) =>
    request(app.getHttpServer())
      [method](`/api/v1${path}`)
      .set('Authorization', `Bearer ${accessToken}`);
  return {
    get: call('get'),
    post: call('post'),
    put: call('put'),
    patch: call('patch'),
    delete: call('delete'),
  };
}

export type UserApi = ReturnType<typeof apiAs>;
