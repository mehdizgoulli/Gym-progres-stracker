import { describe, expect, it } from 'vitest';

import { buildContentSecurityPolicy } from './csp';

describe('buildContentSecurityPolicy', () => {
  it('only allows scripts carrying the nonce in production', () => {
    const csp = buildContentSecurityPolicy('abc123', false);
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
  });

  it('forbids framing and plugins', () => {
    const csp = buildContentSecurityPolicy('n', false);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain('upgrade-insecure-requests');
  });

  it('allows unsafe-eval only in development', () => {
    expect(buildContentSecurityPolicy('n', true)).toContain("'unsafe-eval'");
  });
});
