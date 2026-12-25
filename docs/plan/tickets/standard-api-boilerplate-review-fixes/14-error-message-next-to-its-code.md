# 14 — Error message next to the code of each request part

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/07-one-source-for-implied-error-codes.md`

## What to build

The message of the error a wrong path parameter, query or body gives is held in the same place as its error code. The request handling no longer chooses the message with a separate check for the query. No behaviour changes.

**Test seam:** seam B, the public imports of `http`, through the existing tests.

## Acceptance criteria

- [ ] The error code and the message of each request part are written together, once, in the Library
- [ ] The request handling has no condition on one named request part to choose the message
- [ ] The existing tests pass without a change to their expectations, and the committed API Contract does not change
