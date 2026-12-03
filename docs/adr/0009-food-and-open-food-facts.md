# ADR 0009 — Foods, diary and Open Food Facts

- **Status:** Accepted
- **Date:** 2026-12-03

## Open Food Facts (OFF)

- **No search while typing.** OFF allows 10 searches and 15 product reads per minute and IP, and blocks
  search-as-you-type. Typing only searches our own database; asking OFF takes a click or Enter.
- **Two steps.** `search.openfoodfacts.org` returns names but no nutrition values, and the older search
  endpoints that do were unavailable when tested. So values are fetched for the picked product only.
- **Products are stored on first use**, shared by all users and read-only. They are not refreshed; a wrong
  product is replaced by a custom food.
- **The client is defensive:** fixed hosts, no redirects, 4 s per attempt and 8 s in total, two retries,
  1 MB at most, a circuit breaker, and a budget below OFF's limits for the whole server (in memory, which
  fits our single API container). Search text is reduced to plain words, since OFF has a query language.
- **Their data is untrusted.** Every field may be missing or absurd. Products without calories, or with
  impossible values, are refused with the advice to create the food instead.
- **User-Agent:** OFF asks for `Name/Version (contact)`. The default names no person and no contact;
  set `OFF_USER_AGENT` in production if you want to give one.
- **Licence:** the data is under the ODbL, so the interface credits Open Food Facts.

## Foods and diary

- **Values are per 100 g. A missing macro is unknown (null), not zero**; totals say what is incomplete.
- **Diary entries refer to the food**, they do not copy its values. Correcting a custom food therefore
  corrects the past too, which is what a correction should do.
- **A food in use cannot be deleted** (409). The foreign keys are deferrable, as in ADR 0004.
- **Saved meals are copied** into the diary when used.

## Basic foods (added 2026-12-03)

- **155 unpackaged foods ship as a migration**, because Open Food Facts is weak there. They come from USDA
  FoodData Central (SR Legacy, April 2018, public domain); each row names its entry in a comment.
- **Carbohydrates are stored without fibre**, as on European labels and in Open Food Facts. The USDA counts
  fibre as carbohydrate. Calories are theirs, unchanged.
- **Raw and cooked versions are separate foods.** 100 g of dry rice becomes about 280 g when cooked, so
  mixing them up is the most common logging mistake.
