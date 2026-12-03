# ADR 0008 — Nutrition targets

- **Status:** Accepted
- **Date:** 2026-12-03

## Decisions

- **Targets are only ever calculated**, never typed in. The formulas and constants are pure functions in
  `packages/shared/src/domain/nutrition.ts`; the rules are in the `fitness-domain` skill.
- **Five goals**: CUT −20%, MILD_CUT −10%, MAINTAIN, LEAN_BULK +10%, BULK +15%.
- **Guard rails:** never below the energy used at rest (the API says when it raised the target), and
  nothing below 18 years, where the formula is not valid.
- **The latest body weight counts**, not the 7-day average. A swing of 1 kg moves the target by about 15
  kcal, which is not worth a second rule to explain.
- **Goals are a history** (`validFrom`), with the numbers they came from. A change takes effect on the
  user's today; several changes on one day are one goal; past days are never rewritten.
- **When data is removed, the last goal stays** and the API lists what is missing.
- **`NutritionGoalsModule` depends on no other feature.** It reads the few columns it needs itself, so that
  the users and body-metrics modules can both call it without a cycle.
- **Recalculation runs after the change was saved**, in its own transaction with the user row locked. If it
  failed, the weight would be kept and the next change would repair the goal.
