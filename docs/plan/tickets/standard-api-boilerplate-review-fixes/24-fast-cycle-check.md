# 24 — Fast cycle check for deep structures

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/19-safe-fallback-for-deep-structures.md`

## What to build

The time the logger needs for the cycle check no longer grows with the square of the depth of a field. Today one field 50,000 levels deep blocks a running service for about 7 seconds, and the test of the fallback makes the whole suite slow. The written lines do not change.

**Test seam:** seam B, the public imports of `logger`.

## Acceptance criteria

- [ ] The check whether an object is already open does not search through all open objects
- [ ] Cyclic values, and an object that appears twice without a cycle, are written as before
- [ ] The test of the fallback for a deep structure still reaches the fallback, and passes with a timeout of 10 seconds or less
- [ ] Logging a field 50,000 levels deep takes clearly less time than before; the ticket's status notes state both measured times
