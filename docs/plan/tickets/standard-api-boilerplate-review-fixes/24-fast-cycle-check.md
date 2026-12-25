# 24 — Fast cycle check for deep structures

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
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

## Status notes

- **Measured:** one call of the logger with one field 50,000 levels deep, Bun 1.5.0, 3 runs each: before 7.3 to 7.9 s, after 2.3 s.
- **Test:** the timeout of the deep-structure test is now 10 s. With the old code it failed on that timeout (16.7 s).
- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass; tests pass; coverage 100% of lines and functions for the changed logger files; acceptance 4 of 4 criteria met.
- **Acceptance note:** the acceptance check measured the same call again, 3 runs each: before 7.18 to 7.63 s, after 2.22 to 2.26 s. The old and the new code wrote identical lines for cyclic values and repeated objects, on the normal path and in the fallback.
- uncovered: none
- unverified: 0 criteria
