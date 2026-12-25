# 14 — Error message next to the code of each request part

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/07-one-source-for-implied-error-codes.md`

## What to build

The message of the error a wrong path parameter, query or body gives is held in the same place as its error code. The request handling no longer chooses the message with a separate check for the query. No behaviour changes.

**Test seam:** seam B, the public imports of `http`, through the existing tests.

## Acceptance criteria

- [ ] The error code and the message of each request part are written together, once, in the Library
- [ ] The request handling has no condition on one named request part to choose the message
- [ ] The existing tests pass without a change to their expectations, and the committed API Contract does not change

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions. The same error is still written in `apps/api/src/infrastructure/routes.ts:21`; ticket 15 covers it.
- **Checks:** typecheck pass (24 files); tests pass (78 of 78); coverage 97.95% of lines and 99.02% of functions, threshold 0.7; acceptance 3 of 3 criteria met.
- uncovered: none in the changed files
- unverified: 0 criteria
