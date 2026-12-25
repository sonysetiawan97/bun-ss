# 23 — State the limit of the test setup

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/13-temporary-log-folder-in-tests.md`

## What to build

The comment in `test-setup.ts` says that the temporary log folder applies only when `bun test` starts in the repository root. Only the comment changes.

## Acceptance criteria

- [ ] The comment states that the setup applies only from the repository root, and what happens when `bun test` starts in an application folder
- [ ] No code changes

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass (24 files); tests pass (87 of 87); coverage 100% of lines and functions, threshold 0.7; acceptance 2 of 2 criteria met.
- uncovered: none
- unverified: 0 criteria
