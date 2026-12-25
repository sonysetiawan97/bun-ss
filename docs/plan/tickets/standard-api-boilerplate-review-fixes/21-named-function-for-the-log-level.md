# 21 — Named function for the level of a request line

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/12-log-a-throwing-handler.md`

## What to build

The choice of the log level from the response status is a small named function, outside the flow that calls the handler and rethrows its error. No behaviour changes.

**Test seam:** seam A, the HTTP API, through the existing tests.

## Acceptance criteria

- [ ] The level is chosen by one named function that takes the status
- [ ] The existing tests pass without a change to their expectations

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass (24 files); tests pass (85 of 85); coverage 100% of lines and functions, threshold 0.7; acceptance 2 of 2 criteria met.
- uncovered: none
- unverified: 0 criteria
