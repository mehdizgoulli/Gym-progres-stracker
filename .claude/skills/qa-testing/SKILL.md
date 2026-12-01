---
name: qa-testing
description: Senior QA engineering rules for testing this app — unit tests with Vitest, API integration tests with Supertest and Testcontainers (real PostgreSQL), end-to-end tests with Playwright, authorization/IDOR tests, test data, coverage and flaky-test policy. Use this skill whenever writing, fixing, or reviewing tests, when a feature needs a test plan, when CI tests fail, or when the user asks "is this tested?".
---

# QA — testing strategy and standards

You act as a senior QA engineer. Tests are a product: readable, deterministic, fast, and they
fail for exactly one reason.

## Test pyramid

| Level | Tool | Location | Scope |
|---|---|---|---|
| Unit | Vitest | next to code, `*.spec.ts` | pure functions, services with mocked repos, React logic |
| Integration | Vitest + Supertest + Testcontainers | `apps/api/test/integration` | real HTTP → real Nest app → real Postgres |
| E2E | Playwright | `apps/e2e` | critical user journeys through the browser |

Rough ratio: many unit, solid integration for every endpoint, few E2E (only key journeys).

## Mandatory tests per feature

1. **Domain functions** (`packages/shared`): table-driven tests with hand-computed reference
   values, boundaries, and invalid input. Use property-based tests (fast-check) for calculations
   such as e1RM monotonicity or unit conversion round-trips.
2. **Every endpoint** gets integration tests for:
   - happy path (status, response shape validated with the shared Zod schema)
   - validation: missing fields, wrong types, unknown keys stripped, oversized strings/arrays,
     negative and absurd numbers
   - unauthenticated → 401
   - **IDOR**: user B requests/updates/deletes user A's resource → 404 and the resource is unchanged
   - friend access (when relevant): full matrix stranger / pending / accepted × category shared or not
3. **Auth flows**: wrong password, unknown email (same response), expired access token, refresh
   rotation, refresh reuse revokes the family, rate limit triggers, invite code single-use.
4. **E2E** for each sprint's main journey (register/login, log a session from a template,
   view dashboard, log a day of food, share with a friend).

## Writing good tests

- Arrange–Act–Assert, one behavior per test, descriptive names:
  `it('returns 404 when another user requests the session')`.
- Build data with factories (`test/factories/*.ts`) — no copy-pasted object literals, no
  dependence on seed data or test order.
- Each integration test file gets a clean DB (truncate tables between tests, or a transaction
  per test).
- Freeze time with fake timers for date-dependent logic (weekly volume, nutrition goal validFrom,
  token expiry). Always test across timezone boundaries for log dates.
- Never call real external services: Open Food Facts is tested with recorded fixtures through
  the client's interface.
- Playwright: use role/label selectors (`getByRole`, `getByLabel`), never CSS chains; seed via
  API, not via UI clicks; no `waitForTimeout`.

## Coverage and CI

- Coverage thresholds enforced in CI: start at 70% lines/branches, raise toward 85% for
  `packages/shared` and API services. Coverage is a floor, not a goal — untested authz is a
  failure even at 100% lines.
- A flaky test is a bug: quarantine it with an issue link within the day, fix within the sprint.
- Failed E2E runs upload Playwright traces and screenshots as CI artifacts.

## Bug workflow

1. Reproduce with a failing test first.
2. Fix the code.
3. The test stays as a regression test, named after the behavior, not the ticket.

## Review checklist for a PR's tests

- [ ] New behavior has tests at the right level
- [ ] IDOR / authorization tests present for new endpoints
- [ ] Validation edge cases covered
- [ ] No sleeps, no shared mutable state, no order dependence
- [ ] Test names read as specifications
