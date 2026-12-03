---
name: fitness-domain
description: Domain rules and formulas for the gym tracker — estimated 1RM (Epley), training volume, personal record detection, weekly aggregation, BMR/TDEE (Mifflin–St Jeor), activity factors, goal adjustments, macro targets, food nutrient math, body-weight moving average, and kg/lb conversion. Use this skill whenever code computes, displays, tests, or stores any of these values, or when the user asks how a number on the dashboard or nutrition page is calculated.
---

# Fitness domain logic

All calculations live as **pure, fully tested functions** in `packages/shared/src/domain/`.
The API and the web app import them; nobody re-implements a formula. Constants are named
and exported (no magic numbers). Inputs are validated; functions throw on invalid input
rather than returning NaN.

## Units

- Canonical storage: kg, cm, grams, kcal. Conversion only at the UI edge.
- `1 lb = 0.45359237 kg` (exact). Round only for display: weights to 0.5 kg / 1 lb,
  calories to whole numbers, macros to whole grams.
- Use decimal-safe arithmetic for persisted values (Prisma `Decimal` ↔ string/number mapping
  done in one place).

## Strength

**Estimated 1RM (Epley):** `e1rm = weight × (1 + reps / 30)`; when `reps === 1`, `e1rm = weight`.
- Only computed for `1 ≤ reps ≤ 12` (accuracy drops beyond); return `null` otherwise.
- Not computed for exercises with `loadType = BODYWEIGHT` unless extra load is logged.

**Volume:** set volume = `weight × reps`; session/week volume = sum over working sets.
Sets flagged `isWarmup` are excluded from volume and PRs.

**Weekly aggregation:** ISO weeks (Monday start) computed in the **user's timezone**.

**PR types** (per user, per exercise):
| Type | Definition |
|---|---|
| `MAX_WEIGHT_AT_REPS` | heaviest weight for an exact rep count (1–12) |
| `BEST_E1RM` | highest e1RM of any eligible set |
| `BEST_SESSION_VOLUME` | highest total volume for that exercise in one session |

PR detection runs on session create/update/delete. On edit or delete, affected PRs are
recomputed from history (not just compared against the new set), so deleting a mistaken entry
removes a false PR.

## Body metrics

- Body-weight trend uses a 7-day trailing moving average over logged days.
- Validation ranges (reject outside): body weight 25–350 kg, height 100–250 cm,
  circumferences 10–250 cm.

## Energy and macro targets

**BMR — Mifflin–St Jeor**
- male: `10 × kg + 6.25 × cm − 5 × age + 5`
- female: `10 × kg + 6.25 × cm − 5 × age − 161`
- Age computed from `birthDate` at the target's date.

**Activity factors (TDEE = BMR × factor)**
| Level | Factor |
|---|---|
| SEDENTARY | 1.2 |
| LIGHT | 1.375 |
| MODERATE | 1.55 |
| VERY_ACTIVE | 1.725 |
| EXTRA_ACTIVE | 1.9 |

**Goal adjustment**
| Goal | Adjustment |
|---|---|
| CUT | −20% |
| MILD_CUT | −10% |
| MAINTAIN | 0% |
| LEAN_BULK | +10% |
| BULK | +15% |

**Safety floor:** the calorie target is never set below the user's BMR. When the floor applies,
the API returns a flag so the UI explains that the target was raised.

**Adults only:** Mifflin–St Jeor is not valid below 18 years, so no target is calculated.

**Macros**
- Protein: 2.0 g/kg body weight on CUT/MILD_CUT, 1.8 g/kg otherwise.
- Fat: 25% of target kcal, with a minimum of 0.6 g/kg body weight.
- Carbs: remaining kcal ÷ 4 (never negative; if it would be, reduce fat toward its minimum first,
  then protein).
- Energy per gram: protein 4, carbs 4, fat 9 kcal.

**Recalculation:** a new `NutritionGoal` row (with `validFrom` = today in the user's timezone)
is created when body weight is logged or the profile (height, birth date, sex, activity, goal)
changes. Past days keep the goal that was valid on that date.

## Food math

- `Food` stores nutrients per 100 g. Logged amount: `value = per100 × grams / 100`.
- Daily totals are the sum over `FoodLog` rows for the user's local date.
- Open Food Facts values may be missing or inconsistent: missing nutrients are stored as `null`
  (not 0) and shown as "unknown"; reject entries whose kcal per 100 g exceeds 900.

## Testing requirements

- Table-driven tests with hand-computed reference values for every formula
  (e.g. male, 80 kg, 180 cm, 30 y → BMR 1780 kcal).
- Property-based tests: e1RM ≥ weight; kg→lb→kg round-trip within tolerance; macros' kcal sum
  equals the target within rounding.
- Boundary tests: reps 0, 1, 12, 13; floor activation; missing nutrients.
