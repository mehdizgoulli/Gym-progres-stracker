import { describe, expect, it } from 'vitest';

import { AppConfig } from './app-config.js';
import { parseEnv } from './env.schema.js';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost/db',
  CORS_ORIGINS: 'http://localhost:3000',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
};

describe('AppConfig', () => {
  it('exposes typed values', () => {
    expect(new AppConfig(parseEnv(base)).get('PORT')).toBe(3001);
  });

  it('knows when it runs in production', () => {
    expect(new AppConfig(parseEnv({ ...base, NODE_ENV: 'production' })).isProduction).toBe(true);
    expect(new AppConfig(parseEnv(base)).isProduction).toBe(false);
  });
});
