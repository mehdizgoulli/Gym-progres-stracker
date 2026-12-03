# CLAUDE.md — Gym Tracker

This file gives Claude Code the context for this repository. Read it fully before any task.
Detailed, role-specific rules live in `.claude/skills/` and are loaded when relevant.
The delivery plan lives in `docs/SPRINTS.md`.

## 1. Product

A private web app for a small group of friends to track:

- **Strength training**: workouts logged after the session on a computer, using reusable
  templates that can be adjusted per session. The UI shows the previous performance for each
  exercise so the user knows what to beat.
- **Strength dashboard**: estimated 1RM per exercise, weekly volume (total and per muscle
  group), personal records history with automatic PR detection.
- **Body metrics**: body weight and measurements (waist, arms, chest, …) over time.
- **Nutrition**: food search via Open Food Facts (cached locally), daily food log by meal,
  saved meal templates, calorie and macro targets **calculated by the app** from the user's
  profile (Mifflin–St Jeor + activity factor + goal) and recalculated on new body weight.
- **Friends**: friend requests, and per-category opt-in sharing (workouts, body weight,
  measurements, nutrition). Everything is private by default.

Registration is **invite-only** (invite codes). This is not a public SaaS.

## 2. Tech stack (do not change without an ADR in `docs/adr/`)

| Layer      | Choice                                                                                                                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo   | pnpm workspaces + Turborepo                                                                                                                                                                               |
| Language   | TypeScript `strict: true` everywhere, no `any`                                                                                                                                                            |
| Backend    | NestJS (latest LTS-compatible), Fastify adapter                                                                                                                                                           |
| ORM / DB   | Prisma + PostgreSQL 16                                                                                                                                                                                    |
| Validation | Zod schemas in `packages/shared`, used by API (via a Zod validation pipe) and web forms                                                                                                                   |
| Auth       | Argon2id password hashing, short-lived JWT access token (15 min, kept in memory on the client), rotating refresh token (httpOnly, Secure, SameSite=Strict cookie) with reuse detection; optional TOTP 2FA |
| Frontend   | Next.js (App Router), React Server Components where useful, TanStack Query for client data, react-hook-form + Zod, Tailwind CSS + shadcn/ui, Recharts                                                     |
| Testing    | Vitest (unit, both apps), Supertest + Testcontainers (API integration), Playwright (E2E)                                                                                                                  |
| Logging    | pino (structured JSON, secrets redacted)                                                                                                                                                                  |
| CI/CD      | GitHub Actions → images in GHCR → deploy to VPS via SSH + Docker Compose                                                                                                                                  |
| Runtime    | Docker (non-root, multi-stage), Caddy reverse proxy (auto HTTPS), Postgres not publicly exposed                                                                                                           |

## 3. Repository layout

```
apps/
  api/                 NestJS backend
    src/
      modules/<feature>/   controller, service, repository, dto, policies, *.spec.ts
      common/              guards, pipes, filters, interceptors, decorators
      config/              env schema (Zod) — app fails to boot on invalid env
      prisma/              PrismaService
    prisma/schema.prisma, prisma/migrations/
    test/                  integration + e2e (Testcontainers)
  web/                 Next.js frontend
    src/app/               routes (App Router), route groups (auth), (app)
    src/features/<feature>/ components, hooks, api client functions
    src/components/ui/     shadcn/ui primitives
    src/lib/               api client, auth, utils
  e2e/                 Playwright tests
packages/
  shared/              Zod schemas, DTO types, enums, domain calculations (1RM, TDEE…)
  eslint-config/, tsconfig/
infra/
  docker/              Dockerfiles, docker-compose.yml (dev), docker-compose.prod.yml
  caddy/Caddyfile
  scripts/             backup, restore, server hardening
.github/workflows/     ci.yml, security.yml, deploy.yml
docs/                  SPRINTS.md, adr/, runbooks/
```

## 4. Domain model (source of truth: `apps/api/prisma/schema.prisma`)

- `User` (email, passwordHash, displayName, sex, birthDate, heightCm, activityLevel, goal,
  timezone, unitSystem) · `RefreshToken` (hashed, family, revokedAt) · `InviteCode` · `AuthEvent` (audit)
- `Friendship` (requesterId, addresseeId, status; one per pair) · `SharingSettings` (per-category booleans,
  the same for all friends) — read through `FriendAccessPolicy` only (ADR 0010)
- `Exercise` (name, muscleGroup, loadType, ownerId? — none means global library) · `WorkoutTemplate` → `TemplateExercise`
- `WorkoutSession` (userId, date, templateId?, notes) → `SetLog` (exerciseId, setNumber, weightKg, reps, rpe?, isWarmup)
- `PersonalRecord` (userId, exerciseId, sessionId, type, reps?, value, previousValue?, setLogId?, achievedAt)
  — derived data, rebuilt from `SetLog` on every session change (ADR 0005)
- `Food` (offCode?, name, per-100 g macros, source, createdById?) · `MealTemplate` → `MealTemplateItem`
- `FoodLog` (userId, date, mealType, foodId, grams) · `NutritionGoal` (userId, validFrom, calories,
  macros and the inputs they came from) — derived, recalculated on body weight or profile changes (ADR 0008)
- `BodyMetric` (userId, date, type, value) — one per user, type and day; kg for body weight, else cm

Conventions:

- IDs: UUID v7. Timestamps: `createdAt`/`updatedAt` on every table.
- Units stored canonically: **kg, cm, grams, kcal**. Conversion to lbs happens only in the UI.
- Weights/macros: `Decimal` with fixed precision, never float.
- Training and food log dates are `DATE` in the user's timezone (stored on `User`).
- Every user-owned row has `userId` with an index; deleting a user cascades their data.

## 5. Non-negotiable rules

1. **Authorization on every query.** User-owned data is always fetched with `userId` from the
   verified token, never from the request body or params. Access to another user's data goes
   only through `FriendAccessPolicy` (accepted friendship + category shared).
2. **Validate all input** with Zod at the boundary. Unknown keys are stripped. No raw SQL except
   Prisma tagged templates; `$queryRawUnsafe` is forbidden.
3. **Shared logic lives once** in `packages/shared` (schemas, enums, calculations), never duplicated.
4. **No secrets in code, logs, or errors.** Env validated at boot. Error responses never leak stack
   traces or Prisma messages.
5. **Every feature ships with tests**, including an authorization test proving user A cannot read
   or modify user B's data (IDOR test).
6. **Small, focused changes.** One concern per PR, conventional commits, CI green before merge.
7. **Migrations are forward-only** and reviewed; never edit an applied migration.

## 6. Commands

```bash
pnpm install
pnpm dev                       # api + web + postgres (docker compose)
pnpm lint && pnpm typecheck
pnpm test                      # unit
pnpm test:int                  # API integration (needs Docker)
pnpm test:e2e                  # Playwright
pnpm --filter api prisma migrate dev --name <name>
pnpm --filter api prisma studio
pnpm --filter api invite:create [--days 7]   # prints a single-use registration code
pnpm --filter api seed:demo    # (re)creates two local demo accounts that are friends
docker compose -f infra/docker/docker-compose.yml --profile full up -d --build --wait
                               # production-like stack behind Caddy on :8080 (used by CI E2E)
```

Local facts (see `docs/adr/0002-toolchain-versions.md`):

- API on `:3001`, every route under `/api/v1` (health: `/api/v1/health`, `/api/v1/health/ready`).
  Web on `:3000` proxies `/api/*` to the API so the browser is always same-origin.
- `prisma migrate dev` does not regenerate the client in Prisma 7; run `prisma generate` after it
  (the lint, typecheck, test, build and dev scripts already do). `pnpm dev` applies migrations.
- Dev Postgres on `localhost:5433` (override with `POSTGRES_HOST_PORT`).
- The API is ESM (Nest 12): relative imports end in `.js`. The Prisma client is generated to
  `apps/api/src/generated/prisma` (git-ignored) and is configured in `apps/api/prisma.config.ts`.
- New dependencies with install scripts must be allowlisted in `pnpm-workspace.yaml` (`allowBuilds`).

## 7. Which skill to use

| Task                                                               | Skill                                         |
| ------------------------------------------------------------------ | --------------------------------------------- |
| Any new feature spanning DB → API → UI                             | `fullstack-feature` (orchestrates the others) |
| NestJS modules, Prisma, auth, API design                           | `backend-nestjs`                              |
| Next.js pages, components, forms, charts                           | `frontend-nextjs`                             |
| Writing or reviewing tests                                         | `qa-testing`                                  |
| Docker, CI/CD, deployment, backups, server                         | `devops-pipeline`                             |
| Before merging anything touching auth, data access, input or infra | `security-review`                             |
| 1RM, volume, PR detection, TDEE, macros, unit conversion           | `fitness-domain`                              |

## 8. Definition of Done (every task)

- [ ] Lint, typecheck, unit and integration tests pass locally and in CI
- [ ] New endpoints have authz + validation + IDOR test
- [ ] No `any`, no `console.log`, no commented-out code, no TODO without an issue link
- [ ] Shared schemas updated; API and web compile against them
- [ ] Migration reviewed; seed data updated if needed
- [ ] `security-review` checklist passed for sensitive changes
- [ ] Docs updated (this file, ADR, or runbook) when behavior or architecture changes
