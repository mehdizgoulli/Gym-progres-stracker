# ADR 0004 — Exercise library and workout templates

- **Status:** Accepted
- **Date:** 2026-12-02

## Decisions

- **One `exercises` table.** A row without an owner belongs to the global library; a row with one is
  that user's custom exercise. The API derives `isCustom` from this instead of storing it twice.
- **The global library ships as a migration**, not a seed script, so every environment has the same
  exercises with the same ids and no manual step. Changes to it are new migrations.
- **Global exercises answer 404 to writes**, like any row the user does not own: writes are always
  scoped by `ownerId`.
- **`loadType` (`EXTERNAL` or `BODYWEIGHT`)** exists now because e1RM and volume rules depend on it
  from Sprint 3 on.
- **A template's exercise list is saved as a whole.** Array order is the position, and the template
  row is locked while saving, so two simultaneous saves cannot mix.
- **An exercise appears at most once per template.** This keeps "previous performance per exercise"
  unambiguous when logging.
- **An exercise used in a template cannot be deleted (409).** The foreign key enforcing this is
  `DEFERRABLE INITIALLY DEFERRED`, because deleting a user cascades to their exercises before their
  template rows. Any later table referencing `exercises` needs the same treatment.
