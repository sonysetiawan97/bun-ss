# 09 — Separate tests for the contract check

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/03-api-contract.md`

## What to build

The test of the contract check helper becomes two tests: one for a body that differs from its schema, one for a status that is not declared.

## Acceptance criteria

- [ ] Each of the two concepts has its own test, named after it
- [ ] Every assertion of the old test is still made
- [ ] No source file changes

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass (23 files); tests pass (70 of 70); coverage 100% of lines and functions, thresholds 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: 0 criteria
