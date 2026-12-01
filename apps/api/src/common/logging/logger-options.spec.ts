import { Writable } from 'node:stream';

import { pino } from 'pino';
import { describe, expect, it } from 'vitest';

import { buildLoggerOptions } from './logger-options.js';

function captureLogger() {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      lines.push(chunk.toString());
      callback();
    },
  });
  return { logger: pino(buildLoggerOptions('info', false), stream), lines };
}

describe('buildLoggerOptions', () => {
  it('redacts auth headers and cookies', () => {
    const { logger, lines } = captureLogger();
    logger.info({ req: { headers: { authorization: 'Bearer abc.def', cookie: 'rt=xyz' } } });
    expect(lines.join()).not.toMatch(/abc\.def|rt=xyz/);
    expect(lines.join()).toContain('[REDACTED]');
  });

  it.each(['password', 'refreshToken', 'accessToken', 'passwordHash', 'token'])(
    'redacts nested %s fields',
    (field) => {
      const { logger, lines } = captureLogger();
      logger.info({ body: { [field]: 'super-secret-value' } });
      expect(lines.join()).not.toContain('super-secret-value');
    },
  );

  it('uses pretty transport only when requested', () => {
    expect(buildLoggerOptions('debug', true).transport).toBeDefined();
    expect(buildLoggerOptions('info', false).transport).toBeUndefined();
  });
});
