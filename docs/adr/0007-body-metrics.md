# ADR 0007 — Body weight and measurements

- **Status:** Accepted
- **Date:** 2026-12-03

## Decisions

- **One table for body weight and circumferences**, with a type. Weight is in kilograms, the rest in
  centimetres, and the allowed range depends on the type.
- **One value per user, type and day**, enforced by the database. `PUT /body-metrics` creates or
  overwrites, so correcting a value is the same action as entering it and no edit screen is needed.
- **The trend is a 7-day trailing average over the days that were logged**, computed in shared code.
  Days without a value are skipped, and the days before the requested range are included, so the line
  does not start with a jump. All types get an average; with weekly values it equals the value itself.
- **Body weight is not stored on the user.** Nutrition targets (Sprint 6) read the latest value here.
