# 04 — Separate tests for route method and null data

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/02-standard-request-and-response.md`

## What to build

The test that checks both the choice of a route by method and a `null` result kept in `data` becomes two tests, each named after its one concept.

## Acceptance criteria

- [ ] One test covers choosing a route by method, another covers a `null` result in `data`
- [ ] Every assertion of the old test is still made
- [ ] No source file changes

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass (23 files); tests pass (66 of 66); coverage 100% of lines and functions, thresholds 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: 0 criteria.
