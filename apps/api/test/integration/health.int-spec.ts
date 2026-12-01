import { PROBLEM_CONTENT_TYPE, healthResponseSchema, problemDetailsSchema } from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { TEST_ORIGIN, createTestApp } from '../support/test-app.js';

describe('Health & platform (integration)', () => {
  let app: NestFastifyApplication | undefined;

  beforeAll(async () => {
    app = await createTestApp();
  });

  const server = () => {
    if (!app) throw new Error('App failed to start');
    return app.getHttpServer();
  };

  afterAll(async () => {
    await app?.close();
  });

  it('GET /api/v1/health returns ok', async () => {
    const res = await request(server()).get('/api/v1/health').expect(200);
    expect(healthResponseSchema.parse(res.body)).toEqual({ status: 'ok' });
  });

  it('GET /api/v1/health/ready returns 200 when the database is reachable', async () => {
    const res = await request(server()).get('/api/v1/health/ready').expect(200);
    expect(healthResponseSchema.parse(res.body)).toEqual({
      status: 'ok',
      checks: { database: 'ok' },
    });
  });

  it('returns problem+json with a request id for unknown routes', async () => {
    const res = await request(server()).get('/api/v1/does-not-exist').expect(404);
    expect(res.headers['content-type']).toContain(PROBLEM_CONTENT_TYPE);
    const problem = problemDetailsSchema.parse(res.body);
    expect(problem.requestId).toBe(res.headers['x-request-id']);
  });

  it('echoes a well-formed x-request-id', async () => {
    const res = await request(server()).get('/api/v1/health').set('x-request-id', 'trace-abc-123');
    expect(res.headers['x-request-id']).toBe('trace-abc-123');
  });

  it('sets security headers', async () => {
    const res = await request(server()).get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('allows CORS only for allowlisted origins', async () => {
    const allowed = await request(server())
      .options('/api/v1/health')
      .set('Origin', TEST_ORIGIN)
      .set('Access-Control-Request-Method', 'GET');
    expect(allowed.headers['access-control-allow-origin']).toBe(TEST_ORIGIN);

    const denied = await request(server())
      .options('/api/v1/health')
      .set('Origin', 'https://evil.example.com')
      .set('Access-Control-Request-Method', 'GET');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
});
