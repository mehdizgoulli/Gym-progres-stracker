import type { NextConfig } from 'next';

const apiProxyTarget = process.env.API_PROXY_TARGET;

// Static security headers. The Content-Security-Policy is per-request (nonce) in src/proxy.ts.
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: ['@gym/shared'],
  headers() {
    return Promise.resolve([{ source: '/:path*', headers: securityHeaders }]);
  },
  rewrites() {
    if (apiProxyTarget === undefined) return Promise.resolve([]);
    return Promise.resolve([
      { source: '/api/:path*', destination: `${apiProxyTarget}/api/:path*` },
    ]);
  },
};

export default nextConfig;
