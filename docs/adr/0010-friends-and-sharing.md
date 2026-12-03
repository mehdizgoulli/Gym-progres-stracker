# ADR 0010 — Friends and sharing

- **Status:** Accepted
- **Date:** 2026-12-03

## Decisions

- **One gatekeeper.** `FriendAccessPolicy` is the only way to another user's data: an accepted friendship
  AND the category switched on. It asks the database on every request, so changes work at once.
- **Every refusal is the same 404**, for strangers, pending requests, blocked people, unshared categories
  and ids that do not exist.
- **A separate controller with GET routes only** (`/friends/:friendId/...`). The owner's own endpoints
  never take a user id. An integration test compares its routes with the authorization matrix, so a new
  route without a test fails.
- **Four categories, the same for all friends:** workouts, body weight, measurements, nutrition. All off by
  default. Settings per friend would need a much larger screen for a small group.
- **Categories do not leak into each other.** Body weight cannot be read as a measurement, and nutrition
  shows targets without the weight and energy values they were calculated from. (Someone determined could
  still estimate a weight from protein targets; sharing nutrition implies that much.)
- **Workout notes are never shared.** They are written for oneself.
- **One row per pair of people**, enforced by a unique index on the unordered pair. Asking someone who
  already asked us accepts. A block replaces the row, and the requester is then the one who blocked.
- **Requests go to an exact email address**, and the answer says whether someone uses it. Only logged-in,
  invited people can ask, at most 10 times a minute. Names are shown after accepting, not before.
- **Someone who blocked us looks like someone who does not exist.**

## Addition (2026-12-03): ranking

- `GET /friends/ranking` counts the workouts of this week, for oneself and for friends who share their
  workouts. `FriendAccessPolicy.listFriendsSharing()` decides who is in it, so sharing, unfriending and
  blocking work there at once, too. It shows a number only, which the same friends can already see in the
  list of workouts.
