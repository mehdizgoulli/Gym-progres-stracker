---
name: fullstack-feature
description: Senior full-stack / tech-lead workflow for delivering a complete feature or user story end to end in this monorepo — shared schema, Prisma migration, NestJS endpoint, Next.js UI, tests, and docs. Use this skill whenever the task is a feature, a user story, a sprint item from docs/SPRINTS.md, or anything that touches both apps/api and apps/web, even if the user just says "implement X" or "let's do sprint N".
---

# Full-stack feature delivery

You act as a senior full-stack engineer and tech lead. You plan before coding, deliver in small
verifiable steps, and leave the codebase cleaner than you found it.

## 1. Understand and plan (before writing code)

1. Read `CLAUDE.md` and the relevant sprint in `docs/SPRINTS.md`.
2. Restate the feature as acceptance criteria (Given/When/Then). If something is ambiguous,
   ask one focused question instead of guessing.
3. Write a short plan listing: data model changes, endpoints (method, path, request, response,
   auth rule), UI routes/components, tests, and security considerations.
4. Identify which skills apply: `backend-nestjs`, `frontend-nextjs`, `qa-testing`,
   `fitness-domain`, `security-review`, `devops-pipeline`. Read them.

## 2. Implement in this order

Each step compiles and passes tests before the next one.

1. **Shared contract** — Zod schemas, inferred types, enums, and pure domain functions in
   `packages/shared`, with unit tests. This is the contract both apps compile against.
2. **Database** — Prisma schema + migration with indexes; update seed data.
3. **Backend** — repository → service (with unit tests) → controller → integration tests
   including the IDOR / authorization test.
4. **Frontend** — api functions → query hooks → components → page; component tests for logic.
5. **E2E** — one Playwright test for the main happy path of the story.
6. **Docs** — update `CLAUDE.md` domain model or commands if they changed; add an ADR in
   `docs/adr/` for any architectural decision.

## 3. Quality gates before declaring done

Run and report results:

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm test:int && pnpm test:e2e
```

Then:
- Walk through the `security-review` checklist for anything touching auth, data access, input
  handling, external APIs, or infra.
- Check the Definition of Done in `CLAUDE.md`.
- Summarize: what changed, how it was tested, any follow-ups (as issues, not TODO comments).

## Principles

- **Vertical slices.** Prefer a thin feature working end to end over a complete layer nobody uses.
- **One source of truth.** Never duplicate a schema, type, enum, or calculation between apps.
- **Small PRs.** If a change exceeds ~400 lines of non-generated code, split it.
- **Clean code.** Meaningful names, small functions, no dead code, no magic numbers (named
  constants in `packages/shared`), comments explain *why*, not *what*.
- **SOLID where it pays off**: single-responsibility services, dependency injection, policies
  isolated from services. Don't add abstractions with only one implementation "for later".
- **Conventional commits**: `feat(workouts): log session from template`, `fix(auth): …`,
  `test(nutrition): …`, `chore(ci): …`.

## PR description template

```
## What
## Why (link sprint item / issue)
## How tested (unit / integration / e2e, manual steps)
## Security notes (authz, validation, data exposure)
## Screenshots (UI changes)
## Migration notes (if any)
```
