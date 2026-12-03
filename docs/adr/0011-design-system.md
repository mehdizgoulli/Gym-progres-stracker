# ADR 0011 — Design system

- **Status:** Accepted
- **Date:** 2026-12-03

## Context

The features were built with default components. Three directions were shown on real screens (Iron,
Logbook, Club), and **Club** was chosen: bright flat tiles, round shapes, and weight plates seen from the
front as the signature shape.

## Decisions

- **Tokens in `apps/web/src/app/globals.css`, nowhere else.** Each colour is `light-dark(light, dark)`, so
  a theme is only the `color-scheme` of the page. There are no `dark:` classes.
- **The theme is a cookie** (`theme`: system, light or dark). The server renders it, so nothing flashes and
  no inline script has to pass the CSP. It holds no personal data.
- **Tiles** (`surface tile-sky`, `tile-lemon`, `tile-leaf`, `tile-night`) redefine the tokens for what is
  inside them. Buttons, fields and charts work on them without special cases. Colours have a meaning:
  sky is strength, lemon is food and records, leaf is the body.
- **Text is ink on every bright colour**, never white, to keep at least 4.5:1. Chart marks have 3:1.
- **Fonts:** Bricolage Grotesque for headings and large numbers, Figtree for the rest. They come from npm
  (`@fontsource-variable`), so neither the browser nor the build contacts a font service.
- **Feedback after every action.** A toast says what happened. What can be put back (a food, a body value)
  is removed at once with an Undo. What cannot (a workout, a template, a friendship) asks first with
  `confirmAction()`, which replaces `window.confirm`.
- **The bell counts only what needs an answer**, which is friend requests. Records of the last week are
  listed there without a number. Both come from existing endpoints, fetched every minute while the app is
  open.
- **Navigation is one element**: a tab bar at the bottom of phones, a pill in the header on larger screens.
- **Motion is short and respects `prefers-reduced-motion`.**

## New dependencies

Radix alert dialog, popover and dropdown menu (focus handling and keyboard use are hard to get right),
`sonner` (toasts), `lucide-react` (icons), and the two font packages.

## Consequences

- Production builds translate `light-dark()` for older browsers and resolve it once, at the root. So a
  tile lists every token itself, and a unit test fails when one is missing.
- A new screen uses `surface`, `heading-page`, `heading-card` and the tokens. It never uses raw colours,
  except the palette colours together with ink text.
