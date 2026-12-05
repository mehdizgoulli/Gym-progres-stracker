# ADR 0012 — Live workout mode and plate calculator

- **Status:** Accepted
- **Date:** 2026-12-05

## Context

Until now a workout was typed in afterwards, on a computer. Live mode is for the phone in the gym: one
exercise at a time, tick each set, rest between sets, and know at once when a set is a record.

## Decisions

- **The workout in progress lives on the device** (`localStorage`, one key per user), written after every
  change. A locked phone, a reload or a closed tab loses nothing, and no half-finished workout ever reaches
  the API, the charts or friends. Only **Finish** saves it, through the existing endpoint.
  - It holds weights and reps only, which the same browser can already load from the API.
  - It is removed when the workout is saved or discarded, and when the user logs out. It is not removed
    when the session simply expires, so a long rest does not lose a workout.
  - Without storage (some private windows) it works for as long as the tab stays open.
- **Only ticked sets are saved.** Planned sets that were not done are not training.
- **Starting point:** the sets of last time for each exercise, else the targets of the template. "To beat"
  is the best working set of last time.
- **Records live:** `GET /progress/bests` returns the best values so far (from `PersonalRecord`, baselines
  included). `liveRecord()` in `packages/shared` applies the same rules as `computeRecordHistory()`, so the
  pop-up and the saved workout agree. A first value is never a record.
- **Rest timer** stores the time it ends, not a countdown, so it is right after the phone slept. Two
  minutes after a working set, one after a warm-up. Phones vibrate at the end.
- **Plate calculator:** standard plates in the user's unit (kg or lb) and a 20 kg or 45 lb bar, heaviest
  first, with what cannot be loaded. It is shown for exercises whose name says they use a bar, and on
  request for any other weighted one.
- **Typing afterwards stays**, as "Log a past workout", with the keyboard grid.

## Consequences

- A workout is on one device until it is saved. Continuing it on another device would need it on the
  server; not needed for now.
- The rest times are fixed. A setting can come later if people ask for it.
