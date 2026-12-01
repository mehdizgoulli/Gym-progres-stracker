# ADR 0001 — Threat model v1

- **Status:** Accepted
- **Date:** 2026-12-01
- **Scope:** whole system as planned in `docs/SPRINTS.md` (S0–S9). Revisit at S1 (auth), S7
  (Open Food Facts), S8 (friend sharing) and S9 (production).

## Context

A private, invite-only web app for a small group of friends. It stores health-adjacent personal
data: body weight and measurements, birth date, sex, nutrition logs and training history. The
user base is small, but the data is sensitive and the people are known to each other, which
makes **curious insiders** (an authenticated friend) as relevant as anonymous internet attackers.

## Assets

| Asset                                                               | Why it matters                                  |
| ------------------------------------------------------------------- | ----------------------------------------------- |
| Account credentials (password hashes, refresh tokens, TOTP secrets) | Account takeover                                |
| Personal profile (birth date, sex, height) and body metrics         | Health-adjacent personal data                   |
| Training and nutrition logs                                         | Personal data; integrity matters for PR history |
| Friendship graph and sharing settings                               | Controls who sees what                          |
| Invite codes                                                        | The only gate to registration                   |
| Server, database, backups, CI secrets, GHCR images                  | Full compromise of everything above             |

## Trust boundaries

```
Browser ──HTTPS──▶ Caddy ──▶ web (Next.js)          [internal Docker network "edge"]
                     └─────▶ api (NestJS) ──▶ Postgres  [internal network, no published port]
api ──HTTPS──▶ Open Food Facts (untrusted third party, S7)
GitHub Actions ──SSH (restricted key)──▶ VPS (deploy)
Backups ──age-encrypted──▶ off-site object storage
```

1. Internet → Caddy (TLS termination, body size limit).
2. Browser → API: every request is untrusted; the API is the only security boundary.
3. User A → user B's data: crossed only through `FriendAccessPolicy`.
4. API → Open Food Facts: responses are untrusted input.
5. CI → production: deploy credentials and image supply chain.

## Threats (STRIDE) and mitigations

| #   | Threat                                                                    | Mitigation                                                                                                                                     | Sprint                          |
| --- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| S1  | Credential stuffing / brute force on login                                | Argon2id, generic errors, per-IP and per-email throttling, progressive delay, optional TOTP                                                    | S1, S9                          |
| S2  | Stolen refresh token reused                                               | Rotating opaque tokens stored hashed, family revocation on reuse, `AuthEvent` audit                                                            | S1                              |
| S3  | Access token theft via XSS                                                | Token kept in memory only; nonce-based CSP without `unsafe-inline` scripts; no `dangerouslySetInnerHTML`                                       | S0, S1                          |
| S4  | CSRF on cookie-authenticated refresh                                      | Refresh cookie `SameSite=Strict; Path=/api/v1/auth`, `Origin` allowlist check; all other endpoints use bearer tokens                           | S1                              |
| S5  | Registration by outsiders                                                 | Single-use invite codes created only via admin CLI                                                                                             | S1                              |
| T1  | **IDOR**: reading/modifying another user's rows by id                     | `userId` always from the verified token; repositories scope every query by `userId`; 404 on miss; mandatory IDOR integration test per endpoint | every sprint                    |
| T2  | Friend sees non-shared categories, or writes to friend data               | `FriendAccessPolicy` (accepted friendship AND category shared), read-only friend endpoints, full authorization matrix test                     | S8                              |
| T3  | Mass assignment (e.g. `userId` in body)                                   | Zod schemas at the boundary strip unknown keys                                                                                                 | S0+                             |
| T4  | SQL injection                                                             | Prisma only; raw SQL via tagged templates; `$queryRawUnsafe` forbidden (lint + review)                                                         | S0+                             |
| T5  | Malicious food data from Open Food Facts (stored XSS, oversized payloads) | Zod-validated, length-limited, rendered as text only, timeout + circuit breaker                                                                | S7                              |
| R1  | User denies account actions; undetected attacks                           | `AuthEvent` audit trail; structured logs with request id                                                                                       | S1                              |
| I1  | Secrets or tokens in logs                                                 | pino redaction (auth headers, cookies, password/token fields) — unit-tested                                                                    | S0                              |
| I2  | Stack traces / Prisma messages in error responses                         | Global RFC 7807 filter returns generic bodies; details only in logs — unit-tested                                                              | S0                              |
| I3  | User enumeration via login/register responses or timing                   | Generic messages, dummy-hash verification for unknown emails                                                                                   | S1                              |
| I4  | Database exposed to the internet                                          | Postgres on an internal network with no published port; SSH tunnel for admin                                                                   | S0 (dev binds to 127.0.0.1), S9 |
| I5  | Backup leak                                                               | `age` encryption with private key held offline                                                                                                 | S9                              |
| D1  | Request flooding / large bodies                                           | Global throttler, stricter auth throttles, 1 MB body limit (API and Caddy), capped pagination and date ranges                                  | S0, S1, S4                      |
| E1  | Container breakout / privilege escalation                                 | Non-root, read-only FS, `cap_drop: ALL`, `no-new-privileges`, resource limits                                                                  | S0, S9                          |
| E2  | Supply chain (malicious dependency, action, image)                        | Frozen lockfile, pnpm build-script allowlist, minimum release age, actions pinned to SHAs, Dependabot, `pnpm audit`, CodeQL, Trivy, gitleaks   | S0, S9                          |
| E3  | Compromised CI deploy credentials                                         | Restricted SSH key (`command=`), pinned host key, GitHub Environment approval for production                                                   | S9                              |

## Accepted risks (v1)

- `style-src 'unsafe-inline'` in the CSP: charts and UI primitives set inline style attributes.
  Style injection is a much weaker vector than script injection, and scripts remain nonce-only.
- `pnpm audit` moderate findings in dev-only tooling (glob/minimatch via the Nest CLI) are not
  blocking; high and critical are.
- A single VPS is a single point of failure; mitigated by tested restores, not by redundancy.

## Consequences

- Every endpoint PR must show validation, authorization and an IDOR test (`CLAUDE.md` §5).
- The `security-review` skill checklist is run before merging anything touching auth, data
  access, input handling, external calls or infrastructure.
