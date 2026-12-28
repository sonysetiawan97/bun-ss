# 01 — Refresh keeps the token when it fails

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/12-auth-refresh.md`

## What to build

When reading the user or signing the access token fails, the client can use the same refresh token again. Everything that can fail runs before the new token is stored.

## Acceptance criteria

- [ ] A failure to read the user leaves the refresh token usable
- [ ] A failure to sign the access token leaves the refresh token usable
- [ ] Reuse, expiry and two refreshes at once behave as before

## Status notes

- **Review:** not run.
- **Checks** (all seven tickets together): typecheck pass (80 files); unit tests pass (257 of 257); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (121 of 121).
- **Limit:** A response that is lost after the exchange still costs the client its token; that is part of the design of rotation.
