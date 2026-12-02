import { describe, expect, it } from 'vitest';

import { InvalidEnvError, parseEnv } from './env.schema.js';

const validEnv = {
  DATABASE_URL: 'postgresql://user:s3cret@localhost:5432/gym',
  CORS_ORIGINS: 'http://localhost:3000, https://gym.example.com',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
};

describe('parseEnv', () => {
  it('applies defaults and parses the CORS allowlist', () => {
    const env = parseEnv(validEnv);
    expect(env.PORT).toBe(3001);
    expect(env.NODE_ENV).toBe('development');
    expect(env.CORS_ORIGINS).toEqual(['http://localhost:3000', 'https://gym.example.com']);
  });

  it('fails when DATABASE_URL is missing', () => {
    expect(() => parseEnv({ CORS_ORIGINS: validEnv.CORS_ORIGINS })).toThrow(InvalidEnvError);
  });

  it('rejects a non-postgres database url', () => {
    expect(() => parseEnv({ ...validEnv, DATABASE_URL: 'mysql://u:p@h/db' })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('rejects an invalid CORS origin', () => {
    expect(() => parseEnv({ ...validEnv, CORS_ORIGINS: 'not a url' })).toThrow(/CORS_ORIGINS/);
  });

  it('rejects a short JWT secret', () => {
    expect(() => parseEnv({ ...validEnv, JWT_ACCESS_SECRET: 'x'.repeat(31) })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
  });

  it('never includes variable values in the error message', () => {
    const secret = 'mysql://user:TOP-SECRET@host/db';
    try {
      parseEnv({ ...validEnv, DATABASE_URL: secret });
      expect.unreachable();
    } catch (error) {
      expect(String(error)).not.toContain('TOP-SECRET');
    }
  });
});
