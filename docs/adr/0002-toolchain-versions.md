# ADR 0002 — Toolchain versions and module format

- **Status:** Accepted
- **Date:** 2026-12-01

## Context

Sprint 0 fixes the concrete versions behind the stack in `CLAUDE.md` §2. A few choices are
not the newest release and need a recorded reason.

## Decisions

| Tool       | Version  | Reason                                                                                                                                                                     |
| ---------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js    | 24 LTS   | Current LTS; native `process.loadEnvFile` / `--env-file-if-exists`.                                                                                                        |
| pnpm       | 12       | Build scripts are blocked unless allowlisted (`allowBuilds` in `pnpm-workspace.yaml`), and new releases have a minimum age before install. Both are supply-chain defenses. |
| TypeScript | 6.0      | TS 7 (native compiler) is not yet supported by typescript-eslint (`<6.1`) or the Nest CLI.                                                                                 |
| NestJS     | 12 (ESM) | Nest 12 is ESM-only, so the API is `"type": "module"` with `NodeNext` resolution and `.js` import suffixes.                                                                |
| Prisma     | 7.10     | Latest stable (8.x is RC). Uses the `prisma-client` generator (ESM output in `src/generated/prisma`), the `pg` driver adapter, and `prisma.config.ts`.                     |
| Next.js    | 16       | App Router, Turbopack, `proxy.ts` (formerly middleware) issues the per-request CSP nonce.                                                                                  |
| ESLint     | 9        | `eslint-config-next` still depends on plugins (react, jsx-a11y, import) capped at ESLint 9. Move to 10 when they support it.                                               |
| Vitest     | 5        | API tests use `unplugin-swc` because esbuild does not emit decorator metadata needed by Nest DI.                                                                           |

## Other decisions

- **Same-origin API everywhere.** The browser always calls `/api/v1/...` on its own origin:
  Caddy routes it in production and in the containerized stack, and Next.js rewrites it in
  host-based dev (`API_PROXY_TARGET`). This keeps CSP `connect-src 'self'` and lets the refresh
  cookie be `SameSite=Strict` without CORS for normal use. CORS is still an explicit allowlist.
- **No `@nestjs/config` / `nestjs-pino`.** Env is a single Zod schema behind `AppConfig`; logging
  uses Fastify's built-in pino logger plus a small Nest `LoggerService` adapter. Fewer
  dependencies, same behavior.
- **Dev Postgres on host port 5433** (`POSTGRES_HOST_PORT`), to avoid clashing with a local
  PostgreSQL install on 5432.
- **Dependabot** (built into GitHub, no app install) rather than Renovate.

## Consequences

- When typescript-eslint supports TS 7 and the Next ESLint plugins support ESLint 10, upgrade
  both in one dedicated PR.
- The `effect` override in `pnpm-workspace.yaml` (security fix pulled in by Prisma's CLI) is
  removed once Prisma ships a fixed version.

## Repository visibility and GitHub security features

The repository is **public** (decided 2026-12-01) so that branch protection, CodeQL and
dependency review are available on the free plan. The deployed instance and all user data stay
private; no secrets live in the repository (gitleaks in CI plus GitHub secret scanning with push
protection).

- `main` is protected: changes land through a PR with all CI checks green, no force pushes,
  no deletion, conversations resolved.
- Enabled: Dependabot alerts and security updates, secret scanning and push protection,
  private vulnerability reporting (see `SECURITY.md`).
- CodeQL and dependency review run only when the repository is public
  (`!github.event.repository.private`), so making it private again degrades gracefully.
