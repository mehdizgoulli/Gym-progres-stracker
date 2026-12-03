# Delivery Plan — Sprints

Sprint length: **2 weeks** (adjust to your availability; scope stays the same).
Each sprint ends with: a demo of working software, CI green on `main`, and a short retro note
appended at the bottom of the sprint section.

Roles referenced below map to skills in `.claude/skills/`:
**FS** fullstack-feature · **BE** backend-nestjs · **FE** frontend-nextjs · **QA** qa-testing ·
**OPS** devops-pipeline · **SEC** security-review · **DOM** fitness-domain

| Phase                  | Sprints       | Outcome                                                |
| ---------------------- | ------------- | ------------------------------------------------------ |
| 0. Foundation          | S0            | Monorepo, tooling, CI, local Docker stack              |
| 1. Auth + training log | S1, S2, S3    | Secure accounts, exercises, templates, session logging |
| 2. Strength dashboard  | S4            | 1RM, volume, PRs on charts                             |
| 3. Body metrics        | S5            | Weight + measurements with trends                      |
| 4. Nutrition           | S6, S7        | Calculated targets, food search, daily log             |
| 5. Friends + sharing   | S8            | Friend requests, per-category sharing                  |
| 6. Design              | Design sprint | A distinctive, polished look in light and dark         |
| 7. Production          | S9            | Hardened VPS, CD pipeline, backups, monitoring         |

---

## Sprint 0 — Foundation

**Goal:** an empty but production-shaped skeleton where every later feature has an obvious home.

- **OPS:** pnpm + Turborepo monorepo; `apps/api`, `apps/web`, `packages/shared`, shared tsconfig
  and ESLint (typescript-eslint strict, import order, no-floating-promises); Prettier;
  Husky + lint-staged + commitlint (conventional commits).
- **OPS:** `infra/docker/docker-compose.yml` for dev (postgres:16 with healthcheck, api, web).
  Multi-stage Dockerfiles for api and web, non-root user.
- **OPS:** `ci.yml`: install (frozen lockfile, cache) → lint → typecheck → unit tests → build.
  `security.yml`: CodeQL, gitleaks, `pnpm audit --audit-level=high`, Dependabot/Renovate config.
  Branch protection on `main`: PR + green CI required.
- **BE:** NestJS on Fastify; env schema with Zod (boot fails on invalid env); pino logger with
  redaction; global exception filter (RFC 7807 problem+json); `/health` (liveness) and
  `/health/ready` (DB check); helmet, strict CORS allowlist, global throttler; Prisma init.
- **FE:** Next.js App Router with Tailwind + shadcn/ui; layout shell; security headers and CSP
  in `next.config`; typed API client wrapper in `src/lib/api`.
- **QA:** Vitest configured in all packages; Testcontainers harness for API integration tests;
  Playwright skeleton with one smoke test; coverage thresholds set (start at 70%).
- **SEC:** threat model v1 in `docs/adr/0001-threat-model.md`.

**Done when:** `pnpm dev` starts the stack, `/health/ready` returns 200, CI runs on a PR and blocks
merge when red.

**Retro (2026-12-01):**

- Delivered: everything listed above (PR #1). Versions and trade-offs in ADR 0002, threat model
  in ADR 0001. Health endpoints live under `/api/v1/health`.
- Went well: running CI on a clean checkout caught three issues local runs hid (git-ignored
  Prisma client needed before lint, empty `public/` dir not tracked, gitleaks permissions).
- Learned: Next.js nonce CSP requires dynamic rendering; Next rewrites are frozen at build time,
  so the containerized stack routes through Caddy exactly like production.
- Carried to S1: CI migration-sync check (needs the first migration); slimmer API image.

---

## Sprint 1 — Authentication & user profile

**Goal:** friends can join with an invite and log in securely.

- **BE:** `User`, `RefreshToken`, `InviteCode`, `AuthEvent` models. Endpoints: register (with
  invite code), login, refresh (rotation + reuse detection → revoke whole family), logout,
  logout-all, me, update profile, change password. Argon2id hashing. Generic error on login
  failure (no user enumeration). Stricter throttling on auth routes plus progressive delay after
  failed attempts. `JwtAuthGuard` global by default with `@Public()` opt-out. `@CurrentUser()`
  decorator. Admin CLI script to create invite codes.
- **FE:** login, register, logout; in-memory access token with silent refresh; protected route
  group `(app)`; profile form (display name, sex, birth date, height, timezone, unit system).
- **QA:** unit tests for token service; integration tests for every auth flow including refresh
  token reuse, expired tokens, invalid invite, rate limit; Playwright: register → login → logout.
- **SEC:** run full `security-review` checklist on auth module; verify cookie flags; verify
  no tokens in logs.

**Done when:** a new user registers with an invite, logs in, refreshes silently, and a reused
refresh token revokes the session family.

**Retro (2026-12-02):**

- Delivered: everything listed above, in two PRs (API, then web). Design choices in ADR 0003.
- Added beyond the plan: change-password and log-out-everywhere on the profile page, and a check that
  fails the integration run when `schema.prisma` and the migrations drift apart.
- Learned: strict refresh-token reuse detection needs cross-tab locking in the client, and a tight
  rate limit on refresh hurts real users because every page load uses one.
- Carried over: slimmer API image; `AuthEvent` retention policy (S9).

---

## Sprint 2 — Exercise library & workout templates

**Goal:** users can build their training templates.

- **BE:** `Exercise` (seeded global library + user custom exercises), `WorkoutTemplate`,
  `TemplateExercise` with ordering. CRUD with ownership checks; global exercises are read-only.
  Pagination and search on exercises.
- **FE:** exercise picker (search, filter by muscle group, create custom); template editor with
  drag-to-reorder, target sets/reps per exercise.
- **DOM:** muscle group enum in `packages/shared`.
- **QA:** IDOR tests (cannot edit someone else's template or custom exercise); E2E: create template.

**Done when:** a user creates a "Push day" template with ordered exercises and targets.

**Retro (2026-12-02):**

- Delivered: everything listed above, in two PRs (API, then web). Design choices in ADR 0004.
- Added beyond the plan: `loadType` on exercises, which Sprint 3 needs for e1RM and volume.
- Learned: a plain foreign key from template rows to exercises made deleting a user fail. The test for
  that cascade caught it; tables added later that reference `exercises` need the same deferred check.
- Not built: a screen to rename or delete custom exercises. The API supports it.

---

## Sprint 3 — Session logging & PR detection

**Goal:** the core loop — log a past session quickly, see what you did last time.

- **BE:** `WorkoutSession`, `SetLog`, `PersonalRecord`. Start a session from a template (copied,
  not linked for edits) or empty. Bulk save of sets in one transaction. Endpoint returning the
  last performance per exercise. PR detection on save (best weight per rep count, best e1RM,
  best session volume) — recomputed correctly when a session is edited or deleted.
- **FE:** spreadsheet-like logging grid: date picker, keyboard navigation (Tab/Enter), previous
  values shown as placeholders, add/remove sets and exercises on the fly, unsaved-change guard.
  Session history list and detail view. PR badge after save.
- **DOM:** e1RM (Epley, ignored above 12 reps), set volume, PR rules — pure functions with tests.
- **QA:** property-based tests for calculations; integration test for PR recompute on edit/delete;
  E2E: log a session from a template using only the keyboard.

**Done when:** logging a 6-exercise session takes under 2 minutes and PRs are detected.

**Retro (2026-12-02):**

- Delivered: everything listed above, in two PRs (API, then web). Design choices in ADR 0005.
- Added beyond the plan: warm-up sets, which count for neither volume nor records.
- Learned: the form library moved focus a moment after Enter, so fast typing landed in the wrong cell.
  Only the E2E test typing at full speed showed it; the unit test now types without pauses too.
- Known limits: the browser's back button does not ask about unsaved sets, and unweighted exercises
  (pull-ups without added load) have no records. "Under 2 minutes" still needs a real-life check.

---

## Sprint 4 — Strength dashboard

**Goal:** progress becomes visible.

- **BE:** aggregate endpoints: e1RM trend per exercise, weekly volume (total and per muscle
  group), PR timeline. Aggregations done in SQL (Prisma `groupBy` or typed raw tagged template),
  date range params validated and capped.
- **FE:** dashboard page: exercise selector + e1RM line chart, weekly volume bar chart, PR list.
  Loading skeletons, empty states, accessible chart summaries.
- **QA:** integration tests with seeded realistic data; snapshot of aggregate results.

**Done when:** after 4 weeks of seeded data the charts show correct trends.

**Retro (2026-12-03):**

- Delivered: strength trend, weekly volume, volume by muscle and the record timeline, in two PRs (API,
  then web). Design choices in ADR 0006.
- Changed: the staging deploy moved to Sprint 9. Everything about deployment now comes last.
- Added beyond the plan: `pnpm --filter api seed:demo`, a local account with 6 months of training.
- Learned: eleven muscle groups cannot share one stacked chart; a filter plus a ranked list says more.

---

## Sprint 5 — Body weight & measurements

- **BE:** `BodyMetric` with type enum; CRUD; trend endpoint with 7-day moving average for weight.
- **FE:** quick-entry form, charts per metric, unit conversion in UI only.
- **QA:** validation boundaries (no negative or absurd values), IDOR tests.

**Done when:** user logs weight and waist weekly and sees smoothed trend lines.

**Retro (2026-12-03):**

- Delivered: everything listed above, in two PRs (API, then web). Design choices in ADR 0007.
- Charts, the period selector and the length and weight inputs are now shared by all features.
- Learned: keeping the old chart while new data loads is only right within one series; across series it
  showed numbers under the wrong name and unit. Component tests also caught an error message that never
  appeared.

---

## Sprint 6 — Nutrition targets

**Goal:** the app computes personal calorie and macro targets.

- **DOM:** Mifflin–St Jeor BMR, activity factors, goal adjustment, macro split — pure functions
  in `packages/shared` with exhaustive tests.
- **BE:** `NutritionGoal` with `validFrom` history; recompute automatically when a new body weight
  is logged or profile changes; guard rails on minimum calories.
- **FE:** onboarding step for activity level and goal; targets card explaining how they were computed.
- **QA:** table-driven tests against hand-computed reference values.

**Done when:** changing body weight updates today's targets and keeps history intact.

**Retro (2026-12-03):**

- Delivered: everything listed above, in two PRs (API, then web). Design choices in ADR 0008.
- Changed: a fifth goal, "gain weight" (+15%), and no targets below 18 years.
- Learned: "today" can move backwards when a user travels west, so a goal can be dated tomorrow.

---

## Sprint 7 — Food search & daily log

- **BE:** Open Food Facts client (server-side only, timeout, retry with backoff, circuit breaker,
  response validated with Zod, descriptive User-Agent per their API terms). Cache selected foods
  into `Food`. Custom foods. `FoodLog` CRUD by date and meal. `MealTemplate` (save and apply).
  Daily totals endpoint.
- **FE:** debounced food search, portion input in grams, daily log grouped by meal, progress rings
  vs targets, "add saved meal" action.
- **QA:** OFF client tested with recorded fixtures (no live calls in CI); E2E: log a full day.
- **SEC:** treat OFF data as untrusted (validate, length-limit, never render as HTML).

**Done when:** a full day of meals is logged in under 3 minutes with totals vs targets.

**Retro (2026-12-03):**

- Delivered: everything listed above, in two PRs (API, then web). Design choices in ADR 0009.
- Changed: Open Food Facts is searched on request, not while typing, because their limits forbid it.
  Nutrition values are fetched for the picked product only, since their search does not return them.
- Added beyond the plan: recent foods with the portion used last, which is what makes logging quick.
- Learned: check an external API with real requests before designing around its documentation.
- Added right after the sprint: 155 basic foods (rice, eggs, chicken, fruit) from the USDA table.
- Known limits: the basic foods have English names only. "Under 3 minutes" needs a real-life check.

---

## Sprint 8 — Friends & sharing

- **BE:** `Friendship` (request/accept/decline/remove, block), `SharingSettings`.
  `FriendAccessPolicy` guard: accepted friendship AND category shared, checked on every read of
  another user's data. Read-only friend endpoints reuse existing services with the policy.
- **FE:** friends page, requests inbox, sharing toggles, friend profile view showing only shared
  categories.
- **QA:** authorization matrix test (stranger / pending / accepted × each category shared or not);
  verify unsharing takes effect immediately.
- **SEC:** dedicated review of every endpoint reachable with another user's id.

**Done when:** the authorization matrix passes 100% and no friend endpoint allows writes.

**Retro (2026-12-03):**

- Delivered: everything listed above, in two PRs (API, then web). Design choices in ADR 0010.
- The friend pages reuse the owner's charts, diary and workout view, so both always look the same.
- Security review of every endpoint that takes another user's id: no open finding. The matrix test also
  fails when someone adds a friend route without covering it. Breaking the policy on purpose, in three
  ways, made it fail each time.
- Accepted: the answer to a friend request tells a logged-in member whether an email is registered
  (limited to 10 requests a minute).
- Known limits: the same sharing settings apply to all friends, and a new request is only seen on the
  friends page (no notification).

---

## Design sprint — after Sprint 8, before any deployment

**Goal:** the app looks and feels like the work of a senior product designer and a senior frontend
developer, not like a default component library.

- **Direction first:** two or three visual directions shown on real screens (dashboard, logging grid,
  login), one chosen together before anything is rebuilt.
- **Design system:** colour, type, spacing, icons, motion and component states as tokens, for light and
  dark mode, with a theme switch.
- **Every screen redone** with it, for desktop and for a phone held in the gym, including empty, loading
  and error states.
- **Charts** restyled within the rules of ADR 0006.
- **QA:** WCAG AA contrast, keyboard use, reduced motion, screenshots of key screens in both themes.

**Decided (2026-12-03):** the direction is "Club" (ADR 0011). Delivered in steps, each tested before the
next:

1. **Foundation:** colours in light and dark, fonts, components, pop-ups, messages with Undo, notification
   bell, account menu, phone navigation, login screens.
2. **Home page** that answers "what do I do today?", and the **friends ranking** (workouts this week, only
   for friends who share workouts, through `FriendAccessPolicy`). The suggested workout is the template
   done longest ago; templates not used for 28 days no longer take their turn.
3. **Live workout mode** for the phone in the gym: tick sets, rest timer, record pop-up, and the **plate
   calculator**. An interrupted workout must not be lost.
4. **Finish:** empty, loading and error states of every screen, and a check of contrast and keyboard use.

**Done when:** you are proud to show it to your friends.

---

## Sprint 9 — Production hardening & launch

- **OPS:** choose the VPS and the domain together, then deploy to a **staging** environment first (can be
  the same VPS, separate compose project).
- **OPS:** VPS hardening script (SSH keys only, no root login, ufw 22/80/443, fail2ban,
  unattended-upgrades). `docker-compose.prod.yml` with Caddy, read-only containers, resource
  limits, internal network for Postgres. `deploy.yml`: build → Trivy scan (fail on HIGH/CRITICAL)
  → push to GHCR with SHA tag → SSH deploy → `prisma migrate deploy` → health check → automatic
  rollback to previous tag on failure. GitHub Environments with required approval for production.
- **OPS:** nightly encrypted `pg_dump` (age) to off-site storage, 14 daily + 8 weekly retention,
  **tested restore** documented in `docs/runbooks/restore.md`. Uptime monitoring + alert.
- **BE:** optional TOTP 2FA; account data export (JSON) and account deletion.
- **QA:** full regression E2E on staging; load smoke test (k6) on main endpoints.
- **SEC:** final `security-review` across the whole app; securityheaders.com and SSL Labs grade A.

**Done when:** production is live over HTTPS, a restore from backup has been performed
successfully, and the deploy pipeline rolls back a deliberately broken release.

---

## Backlog (post-launch ideas)

Progress photos (encrypted storage), barcode scanning, deload suggestions, PWA offline mode,
push notifications.

**AI, to be brainstormed after the design sprint:** a weekly summary in plain words, logging a meal by
describing it, a coach that suggests the next weights, questions about one's own data. To decide first:
which data may leave the server (opt-in, never a friend's), the monthly cost and a hard limit per person,
and that the app keeps working without it. Numbers stay calculated by the app, not by a model.

Ideas collected during the sprints; sorted at the end of each one (now, later or never). An idea only
jumps the queue if it changes the data we store.

- Rest timer between sets.
- Weight suggestions ("last time 80 kg × 8, try 82.5").
- Training streaks and a calendar.
- Friendly challenges between friends.
- "Most reps" records for bodyweight exercises.
- Screen to rename or delete custom exercises.
