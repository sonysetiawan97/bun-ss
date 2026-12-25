# 22 — Separate test for the rethrown error

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/12-log-a-throwing-handler.md`

## What to build

The test that a failing handler gives one error line and the test that the same error reaches the caller are two tests, each named after what it checks. Only tests change.

**Test seam:** seam A, the request logging of the application.

## Acceptance criteria

- [ ] One test checks the error line, and another checks that the caller receives the same error
- [ ] Both cover a handler that throws and one that rejects
