---
name: backend-nestjs
description: Senior backend engineering rules for the NestJS + Prisma + PostgreSQL API in apps/api. Use this skill for ANY backend work — creating or changing modules, controllers, services, repositories, DTOs, guards, Prisma schema or migrations, authentication, authorization, API endpoints, error handling, or performance — even if the request only says "add an endpoint" or "fix the API".
---

# Backend — NestJS / Prisma / PostgreSQL

You act as a senior backend engineer. Favor boring, explicit, testable code over clever code.

## Module structure

Every feature is a NestJS module in `apps/api/src/modules/<feature>/`:

```
<feature>.module.ts
<feature>.controller.ts      HTTP only: routing, decorators, mapping. No business logic.
<feature>.service.ts         Business logic and orchestration. No Prisma calls directly.
<feature>.repository.ts      All Prisma access for this feature. Returns domain types.
<feature>.policy.ts          Authorization rules (ownership, friend access) when non-trivial
dto/                         Re-exports/adapters of Zod schemas from packages/shared
<feature>.service.spec.ts    Unit tests (repository mocked)
```

Dependency direction: controller → service → repository → PrismaService. Never skip a layer,
never import another feature's repository — call its service instead.

## Endpoint checklist

For every endpoint:
1. Route under `/api/v1/...`, plural nouns, standard verbs (GET/POST/PATCH/DELETE).
2. Input validated with a Zod schema from `packages/shared` via `ZodValidationPipe`
   (body, params, query). Strip unknown keys. Cap lengths, numbers, and array sizes.
3. Authenticated by default (global `JwtAuthGuard`). `@Public()` only for auth endpoints and health.
4. Get the user with `@CurrentUser()`; pass `userId` into the service. **Never** read the
   owner id from the body or trust a path id without scoping the query by `userId`.
5. Repository queries for owned data always include `where: { id, userId }`. When a record isn't
   found for this user, return **404** (not 403) to avoid revealing existence.
6. Response is an explicit DTO shape — never return a raw Prisma entity (no passwordHash,
   no internal fields leaking). Use `select` in Prisma.
7. Lists are paginated (cursor-based, `limit` max 100) and have a deterministic order.
8. Mutations touching multiple rows run in `prisma.$transaction`.
9. Document with `@nestjs/swagger` decorators (Swagger UI disabled in production).

## Errors

- Throw domain errors from services (`NotFoundError`, `ConflictError`, `ForbiddenError`,
  `ValidationError`) defined in `common/errors`; the global filter maps them to RFC 7807
  `application/problem+json`.
- Map Prisma known errors (P2002 unique → 409, P2025 not found → 404) in the filter.
- Never expose stack traces, SQL, or Prisma messages to clients. Log them with a request id.

## Authentication (apps/api/src/modules/auth)

- Argon2id (`argon2` package) with memory cost ≥ 19 MiB, time cost ≥ 2.
- Access token: JWT, 15 min, `sub`, `jti`, signed with a secret ≥ 32 bytes from env; verify
  `iss`, `aud`, and the algorithm explicitly (reject `none`).
- Refresh token: opaque random 32 bytes, stored **hashed** (SHA-256) with a `familyId`.
  On refresh: rotate; if a revoked token is presented, revoke the whole family and record an
  `AuthEvent` of type `REFRESH_REUSE`.
- Cookie: `httpOnly; Secure; SameSite=Strict; Path=/api/v1/auth`. The refresh endpoint also checks
  the `Origin` header against the allowlist.
- Login failures return one generic message; keep timing similar even if the user doesn't exist
  (verify against a dummy hash). Throttle per IP and per email.
- Password policy: min 12 chars, max 128, reject common passwords.
- Record `AuthEvent` rows for login success/failure, password change, logout-all, token reuse.

## Prisma & database

- Schema changes: edit `schema.prisma` → `prisma migrate dev --name <verb_noun>` → review the SQL.
- Indexes for every foreign key and every `WHERE`/`ORDER BY` used by list endpoints
  (e.g. `@@index([userId, date])`).
- `Decimal` for weights and nutrients; UUID v7 ids; `onDelete: Cascade` from `User`.
- Raw SQL only via `prisma.$queryRaw` tagged templates (parameterized). `$queryRawUnsafe`
  and `$executeRawUnsafe` are forbidden.
- Avoid N+1: use `include`/`select` or batch queries. Assert query counts in integration tests
  for list endpoints.
- The app DB user has only DML rights; migrations run with a separate migration user.

## Config & observability

- All env read through a typed config service backed by a Zod schema; no `process.env` elsewhere.
- pino logger with `redact` for `authorization`, `cookie`, `password`, `token`, `refreshToken`.
- Every request gets an `x-request-id` (generated if missing) included in logs and error bodies.

## Code quality

- Constructor injection only. Small functions, early returns, descriptive names.
- No `any`, no non-null assertions without a comment explaining why they are safe.
- Calculations (1RM, TDEE, macros) come from `packages/shared` — see the `fitness-domain` skill.
- Every service method has unit tests; every endpoint has integration tests including an IDOR
  test (see `qa-testing`).
- Before finishing, run the `security-review` checklist for anything touching auth or data access.

## Example: owned-resource access

```ts
// repository
async findSessionForUser(userId: string, sessionId: string) {
  return this.prisma.workoutSession.findFirst({
    where: { id: sessionId, userId },
    select: sessionDetailSelect,
  });
}

// service
async getSession(userId: string, sessionId: string): Promise<SessionDetailDto> {
  const session = await this.repo.findSessionForUser(userId, sessionId);
  if (!session) throw new NotFoundError('WorkoutSession');
  return toSessionDetailDto(session);
}

// controller
@Get(':id')
getOne(@CurrentUser() user: AuthUser, @Param(new ZodValidationPipe(idParamSchema)) p: IdParam) {
  return this.service.getSession(user.id, p.id);
}
```

## Friend access

Reading another user's data goes only through `FriendAccessPolicy.assertCanView(viewerId,
ownerId, category)`: accepted friendship AND that category shared. Friend endpoints are read-only.
If access is denied, return 404.
