import type { Logger } from 'pino';
import { describe, expect, it, vi } from 'vitest';

import { PinoNestLogger } from './pino-nest-logger.js';

function fakePino() {
  const methods = ['info', 'error', 'warn', 'debug', 'trace', 'fatal'] as const;
  return Object.fromEntries(methods.map((m) => [m, vi.fn()])) as unknown as Record<
    (typeof methods)[number],
    ReturnType<typeof vi.fn>
  > &
    Logger;
}

describe('PinoNestLogger', () => {
  it('logs string messages with the Nest context', () => {
    const pino = fakePino();
    new PinoNestLogger(pino).log('Listening', 'Bootstrap');
    expect(pino.info).toHaveBeenCalledWith({ context: 'Bootstrap' }, 'Listening');
  });

  it('merges object messages and keeps the message string', () => {
    const pino = fakePino();
    new PinoNestLogger(pino).error({ requestId: 'r1' }, 'Unhandled error', 'Filter');
    expect(pino.error).toHaveBeenCalledWith(
      { context: 'Filter', requestId: 'r1' },
      'Unhandled error',
    );
  });

  it.each([
    ['warn', 'warn'],
    ['debug', 'debug'],
    ['verbose', 'trace'],
    ['fatal', 'fatal'],
  ] as const)('maps %s to pino %s', (nestLevel, pinoLevel) => {
    const pino = fakePino();
    new PinoNestLogger(pino)[nestLevel]('msg');
    expect(pino[pinoLevel]).toHaveBeenCalledWith({}, 'msg');
  });
});
