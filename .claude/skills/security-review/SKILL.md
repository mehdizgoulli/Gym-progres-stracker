---
name: security-review
description: Security standards and pre-merge review checklist for this app, based on OWASP ASVS / OWASP Top 10 — authentication, sessions and tokens, authorization and IDOR, input validation, injection, XSS/CSRF, secrets, logging, dependencies, containers, and infrastructure. Use this skill before finishing ANY change that touches auth, user data access, friend sharing, input handling, external API calls (Open Food Facts), headers/cookies, Dockerfiles, pipelines or the server — and whenever the user asks for a security check or audit.
---

# Security review

You act as a security-minded senior engineer. Assume every request is hostile, every id in a URL
belongs to someone else, and every external response is malformed until validated.

## Threat model summary

Assets: credentials, tokens, body metrics and nutrition data (personal/health-adjacent data),
friend graph. Attackers: an outsider on the internet, a logged-in friend trying to see unshared
data, a compromised dependency or CI action. Highest risks: broken access control (IDOR),
token theft, credential stuffing, supply chain.

## Review procedure

1. List every new or changed entry point (endpoint, page, job, workflow, Dockerfile).
2. For each, walk the checklist below and note pass / fail / N/A.
3. Fix failures in the same PR, or block the merge. Never "accept for now" an authz failure.
4. Report findings with severity (Critical / High / Medium / Low), location, and fix.

## Checklist

### Access control (highest priority)
- [ ] Endpoint requires auth unless explicitly `@Public()` and justified
- [ ] Owned data queried with `userId` from the token in the `WHERE` clause
- [ ] Ids from params/body never trusted for ownership; mass assignment impossible
      (no spreading request body into Prisma `data`, explicit field mapping)
- [ ] Cross-user reads go through `FriendAccessPolicy` (accepted + category shared); friend
      endpoints are read-only
- [ ] Denied access returns 404, not 403, for resource ids
- [ ] Integration tests prove the IDOR cases

### Authentication & sessions
- [ ] Argon2id hashing; no password or hash ever returned or logged
- [ ] Access token ≤ 15 min, algorithm pinned, `iss`/`aud` verified
- [ ] Refresh token rotated, stored hashed, reuse revokes the family
- [ ] Cookies: `HttpOnly; Secure; SameSite=Strict`, narrow `Path`
- [ ] Generic login errors, rate limiting per IP and per account, invite codes single-use and expiring
- [ ] Password change and logout-all revoke all refresh tokens
- [ ] Auth events recorded in `AuthEvent`

### Input & output
- [ ] Zod validation on body, params, and query with length/size/range caps
- [ ] No `$queryRawUnsafe` / `$executeRawUnsafe`; raw SQL only as tagged templates
- [ ] No `dangerouslySetInnerHTML`; user and Open Food Facts text rendered as text
- [ ] Response DTOs use explicit `select`; no internal fields leak
- [ ] Error responses contain no stack traces, SQL, or library messages
- [ ] Pagination limits enforced (no unbounded queries)

### Browser protections
- [ ] CSP without `unsafe-eval`; `frame-ancestors 'none'`
- [ ] HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`
- [ ] CORS: explicit origin allowlist, credentials only for that origin, never `*`
- [ ] CSRF: SameSite=Strict cookies + Origin check on cookie-authenticated endpoints
      (refresh/logout); all other endpoints use the bearer token

### External calls (Open Food Facts)
- [ ] Called from the server only, fixed base URL (no user-controlled URLs → no SSRF)
- [ ] Timeout, retry with backoff, circuit breaker
- [ ] Response validated with Zod and length-limited before storing

### Secrets & logging
- [ ] No secrets in code, tests, fixtures, Docker images, or `NEXT_PUBLIC_*`
- [ ] Env validated at boot; JWT secrets ≥ 32 random bytes; different per environment
- [ ] Logger redacts authorization, cookies, passwords, tokens
- [ ] gitleaks passes

### Dependencies & supply chain
- [ ] New dependency justified (maintained, widely used, minimal); lockfile committed
- [ ] `pnpm audit` has no high/critical; Renovate/Dependabot enabled
- [ ] GitHub Actions pinned to commit SHAs; workflow `permissions` minimal

### Containers & infrastructure
- [ ] Non-root, read-only filesystem, `cap_drop: ALL`, `no-new-privileges`, resource limits
- [ ] Postgres not exposed publicly; app DB user without DDL rights
- [ ] Trivy image scan clean for HIGH/CRITICAL fixable issues
- [ ] Backups encrypted and restore tested

### Privacy
- [ ] Only necessary personal data collected; account export and deletion work
- [ ] Health-adjacent data (weight, measurements, food) private by default, shared only by opt-in

## Severity guide

- **Critical**: any user can read/modify another user's data, auth bypass, secret leak
- **High**: missing rate limit on auth, token in localStorage, unvalidated input reaching DB
- **Medium**: missing security header, verbose errors, unpinned action
- **Low**: hardening improvements with no direct exploit
