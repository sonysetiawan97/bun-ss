# 03 — Validation without an output parameter

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** 02 Report invalid JSON together with the other wrong fields
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/02-standard-request-and-response.md`

## What to build

Validating one part of a request returns either the value or the list of wrong fields, and no longer changes a list that belongs to its caller. The request handling combines the results. No behaviour changes.

**Test seam:** seam B, the public imports of `http`, through the existing tests.

## Acceptance criteria

- [ ] The validation function has at most three parameters and changes none of its arguments
- [ ] The existing tests of the Library pass without a change to their expectations

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass (23 files); tests pass (65 of 65); coverage 100% of lines and functions, thresholds 0.7; acceptance 2 of 2 criteria met.
- uncovered: none
- unverified: 0 criteria.
