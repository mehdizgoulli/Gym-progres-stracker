import type { IncomingMessage } from 'node:http';

import { describe, expect, it } from 'vitest';

import { generateRequestId } from './request-id.js';

const withHeader = (value?: string) =>
  ({ headers: value === undefined ? {} : { 'x-request-id': value } }) as IncomingMessage;

describe('generateRequestId', () => {
  it('reuses a well-formed incoming id', () => {
    expect(generateRequestId(withHeader('abc-12345678'))).toBe('abc-12345678');
  });

  it.each(['short', 'has spaces in it', 'line\nbreak-injection', 'x'.repeat(65)])(
    'replaces a malformed id (%j) with a UUID v7',
    (value) => {
      expect(generateRequestId(withHeader(value))).toMatch(/^[0-9a-f-]{36}$/);
    },
  );

  it('generates an id when the header is missing', () => {
    expect(generateRequestId(withHeader())).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
  });
});
