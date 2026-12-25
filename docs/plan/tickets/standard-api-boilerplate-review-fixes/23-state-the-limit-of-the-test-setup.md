# 23 — State the limit of the test setup

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/13-temporary-log-folder-in-tests.md`

## What to build

The comment in `test-setup.ts` says that the temporary log folder applies only when `bun test` starts in the repository root. Only the comment changes.

## Acceptance criteria

- [ ] The comment states that the setup applies only from the repository root, and what happens when `bun test` starts in an application folder
- [ ] No code changes
