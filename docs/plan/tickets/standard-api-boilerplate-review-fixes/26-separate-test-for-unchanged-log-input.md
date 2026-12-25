# 26 — Separate test for unchanged log input

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** 24 Fast cycle check for deep structures
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/18-encode-without-changing-its-input.md`

## What to build

The test that a `toJSON` function does not take over the line and the test that the logger leaves the caller's objects unchanged are two tests, each named after what it checks. Only tests change.

**Test seam:** seam B, the public imports of `logger`.

## Acceptance criteria

- [ ] One test checks that a `toJSON` function in the context or in `fields` does not take over the line
- [ ] Another test checks that the context and `fields` objects are unchanged after logging
- [ ] No check of the present test is lost

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass (24 files); tests pass (89 of 89); coverage 100% of lines and functions, threshold 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: 0 criteria
