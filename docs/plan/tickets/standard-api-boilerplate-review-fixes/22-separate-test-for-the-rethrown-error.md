# 22 — Separate test for the rethrown error

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/12-log-a-throwing-handler.md`

## What to build

The test that a failing handler gives one error line and the test that the same error reaches the caller are two tests, each named after what it checks. Only tests change.

**Test seam:** seam A, the request logging of the application.

## Acceptance criteria

- [ ] One test checks the error line, and another checks that the caller receives the same error
- [ ] Both cover a handler that throws and one that rejects

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass (24 files); tests pass (87 of 87); coverage 100% of lines and functions, threshold 0.7; acceptance 2 of 2 criteria met.
- uncovered: none
- unverified: 0 criteria
