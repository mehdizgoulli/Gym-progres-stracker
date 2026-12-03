# ADR 0005 — Workout sessions and personal records

- **Status:** Accepted
- **Date:** 2026-12-02

## Decisions

- **A session is saved whole** (`POST` / `PUT`), matching the logging grid. Sets are replaced on
  edit, so set ids are not stable across edits.
- **Templates are copied, not linked.** `templateId` only records where a session came from and
  becomes null if the template is deleted.
- **Dates are calendar dates in the user's timezone.** "Not in the future" is checked against the
  user's today, not the server's.
- **Warm-up sets** are stored but never count for volume or records.
- **Personal records are derived data, stored as a history.** Each row keeps the value it beat. After
  any change, the records of the affected exercises are deleted and rebuilt from all sets, in the same
  transaction and with the user row locked. This is simple and always right, including for
  corrections and sessions filled in later. The cost grows with one user's history of one exercise,
  which stays small.
- **The first value is a baseline, not a record.** It is stored with `previousValue = null` and not
  reported; otherwise every new exercise or rep count would celebrate itself.
- **One record per kind and session**, the best one: 80 kg then 85 kg is a single record.
- **Unweighted sets have no records.** An e1RM or a volume of 0 kg means nothing, so pull-ups without
  added load are logged but have no PRs. A "most reps" record type would cover them later.
- **Pounds are shown with one decimal**, not rounded to whole pounds as elsewhere, because a value
  typed as 132.5 lb must come back as 132.5 lb. Kilograms are stored with two decimals.
