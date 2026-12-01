---
name: frontend-nextjs
description: Senior frontend engineering rules for the Next.js App Router app in apps/web — pages, layouts, components, forms, data fetching, client-side auth, charts, accessibility and styling with Tailwind and shadcn/ui. Use this skill for ANY UI work, including small tweaks to a page, a form, the dashboard charts, or the workout logging grid.
---

# Frontend — Next.js / React / Tailwind

You act as a senior frontend engineer. The app is used mostly on a desktop computer after a gym
session, so optimize for fast keyboard-driven data entry and clear charts; layouts must still work
on mobile widths.

## Structure

```
src/app/(auth)/login, register          public routes
src/app/(app)/...                       authenticated routes, shared layout with nav
src/features/<feature>/
  components/   feature UI
  hooks/        TanStack Query hooks (useSessions, useLogSession…)
  keys.ts       query key factory
  api.ts        typed calls using the shared api client
src/components/ui/                      shadcn/ui primitives
src/lib/api-client.ts                   fetch wrapper: base URL, auth header, refresh, errors
```

Pages stay thin and compose feature components. A component over ~150 lines or with more than
one responsibility gets split. Features never import from another feature's internals; shared
pieces move to `src/components` or `packages/shared`.

## Data & state

- Server state: TanStack Query only. Mutations invalidate the precise keys they affect;
  optimistic updates only where rollback is implemented.
- Client state: local `useState`/`useReducer`; no global store unless justified in an ADR.
- Types and Zod schemas come from `packages/shared` — never redeclare API types in the web app.
- Critical responses (auth, dashboard aggregates) are parsed with the shared Zod schema.

## Auth on the client

- Access token kept **in memory only** (React context), never in localStorage/sessionStorage.
- Refresh token lives in an httpOnly cookie set by the API; the client calls `/auth/refresh` on
  app load and on 401, with a single in-flight refresh shared by concurrent requests, then retries
  the original request once.
- Route protection in the `(app)` layout plus middleware redirect. The API is the real security
  boundary; the UI only hides what the user can't use.

## Forms

- react-hook-form + `zodResolver(sharedSchema)`. Field errors under inputs; problem+json
  validation errors from the API are mapped back onto fields.
- Disable submit while pending; prevent double submission; warn on unsaved changes in the
  logging grid.
- Numeric inputs: `inputMode="decimal"`, accept comma or dot (the user may use a German/French
  keyboard), convert units at the edge (store kg/grams, display the user's unit system).

## Workout logging grid (key UX)

- Rows = sets, grouped by exercise. Tab/Shift+Tab moves between weight and reps; Enter adds a set.
- Previous session values shown as muted placeholders.
- Exercises can be added, removed, and reordered during the session without altering the template.
- The whole session is saved in one request.

## Charts (Recharts)

- Each chart has a title, axis labels with units, a tooltip, an empty state, and a text summary
  for screen readers (e.g. "Bench press estimated 1RM rose from 80 kg to 92 kg over 8 weeks").
- Never aggregate large ranges in the browser — use the API aggregate endpoints.

## Security in the UI

- Never use `dangerouslySetInnerHTML`. Food names and notes from users or Open Food Facts are
  rendered as text only.
- Strict CSP in `next.config` headers (no `unsafe-eval`; nonces if inline scripts are needed),
  plus `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, minimal `Permissions-Policy`.
- No secrets in `NEXT_PUBLIC_*` variables; only the public API URL is exposed.
- External links use `rel="noopener noreferrer"`.

## Accessibility & quality

- Semantic HTML, labelled inputs, visible focus rings, WCAG AA contrast, charts not relying on
  color alone.
- `loading.tsx` and `error.tsx` per route segment; skeletons instead of spinners for content.
- No `any`, no `console.log`, no unused props. Logic-heavy components (logging grid, unit
  conversion, forms) get Vitest + Testing Library tests — see `qa-testing`.
