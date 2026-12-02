# ADR 0003 — Authentication details

- **Status:** Accepted
- **Date:** 2026-12-02

`CLAUDE.md` §2 fixes the overall design (Argon2id, 15-minute JWT, rotating refresh cookie). This
records the choices made while building it.

## Decisions

- **Authenticated by default.** `JwtAuthGuard` is global; a route is public only with `@Public()`.
- **Strict refresh reuse.** Presenting an already used refresh token ends that session family, with
  no grace period. Consequence: the web client must never send two refreshes with the same cookie,
  including from two tabs. Replaying a token after logout or a password change is rejected but not
  recorded as `REFRESH_REUSE`, so that event stays a real theft signal.
- **Login backoff instead of lockout.** After 5 failures in 15 minutes an account must wait 2 s,
  4 s, 8 s… capped at 60 s. The cap is low so that nobody can lock a friend out; a 12-character
  minimum makes the remaining guess rate harmless. Unknown emails behave identically. This is in
  addition to 10 requests per minute per IP on password routes.
- **Refresh uses only the global rate limit.** Every page load costs one refresh and friends may share
  an IP, while a 256-bit token cannot be guessed, so a stricter limit would only hurt real users.
- **Invite codes and refresh tokens are stored as SHA-256.** They are 256-bit random values, so a
  slow hash adds nothing. A code stays used even after its user is deleted.
- **Failed logins store a hash of the email**, not the email, since people mistype passwords into
  that field. IP and user agent are kept for the audit trail.
- **Access tokens are not revocable.** After logout or a password change, an already issued token
  works for up to 15 minutes. Accepted to avoid a database lookup on every request.
- **Rate-limit counters are in memory**, which is correct for the single API container we run.

## Consequences

- Rotating `JWT_ACCESS_SECRET` only forces clients to refresh; nobody is logged out.
- `AuthEvent` has no retention policy yet; decide one before production (S9).
