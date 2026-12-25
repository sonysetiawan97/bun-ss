# 20 — Separate test for the silence of the Library

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/11-report-unexpected-error-once.md`

## What to build

The test for the `500` response and the test that the `http` Library prints nothing are two tests. The second watches every console method its name covers. Only tests change.

**Test seam:** seam B, the public imports of `http`.

## Acceptance criteria

- [ ] One test checks the `500` response without detail, and another checks that the Library prints nothing
- [ ] The second test fails when the Library writes through `console.log`, `console.info`, `console.warn`, `console.error` or `console.debug`
- [ ] The console methods are restored also when the test fails
