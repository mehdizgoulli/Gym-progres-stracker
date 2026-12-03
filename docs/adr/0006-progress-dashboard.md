# ADR 0006 — Progress dashboard

- **Status:** Accepted
- **Date:** 2026-12-03

## Decisions

- **SQL groups, shared code computes.** The strength trend asks SQL for the heaviest weight per day and
  rep count, and applies `estimateOneRepMax()` to those few rows, so Epley exists once. Volume is a plain
  sum in SQL; an integration test checks it against `trainingVolume()`.
- **Weeks are ISO weeks (Monday) and never cut.** A range is widened to whole weeks; otherwise its first
  and last bars would look like a drop. Weeks without training are returned as zero.
- **Ranges are capped at two years** per request.
- **Volume per muscle group is not a stacked chart.** Eleven colours cannot be told apart. The weekly
  chart has one series and a muscle filter, and a ranked list compares the muscles.
- **Every chart has a text summary and a table** with the same numbers, for screen readers and for exact
  values. Charts use one blue, checked for contrast on the light and dark surfaces.
- **`seed:demo` is for local databases only.** It refuses production and any remote database host,
  because the account's password is public.
