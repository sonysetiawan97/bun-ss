# 20 — Separate test for the silence of the Library

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/11-report-unexpected-error-once.md`

## What to build

The test for the `500` response and the test that the `http` Library prints nothing are two tests. The second watches every console method its name covers. Only tests change.

**Test seam:** seam B, the public imports of `http`.

## Acceptance criteria

- [ ] One test checks the `500` response without detail, and another checks that the Library prints nothing
- [ ] The second test fails when the Library writes through `console.log`, `console.info`, `console.warn`, `console.error` or `console.debug`
- [ ] The console methods are restored also when the test fails

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass (24 files); tests pass (85 of 85); coverage 100% of lines and functions, threshold 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: 0 criteria
