# 08 — Smaller functions for a contract operation

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** 06 Refuse a query schema the API Contract cannot describe, 07 One source for the error code of each request part
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/03-api-contract.md`

## What to build

The function that builds one operation of the API Contract is split: the parameters, the responses and the security each have a function of their own. The pattern that finds path parameters is written once. No behaviour changes.

**Test seam:** seam B, the public imports of `http/openapi`, through the existing tests.

## Acceptance criteria

- [ ] Parameters, responses and security are each built by their own function
- [ ] The pattern for path parameters is written once in the generator
- [ ] The existing tests pass without a change, and the committed API Contract does not change

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass (23 files); tests pass (69 of 69); coverage 100% of lines and functions, thresholds 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: 0 criteria
