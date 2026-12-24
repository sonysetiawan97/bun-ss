# 13 — Temporary log folder for all tests

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/04-logger.md`

## What to build

Running the tests no longer adds lines to the log folder of the development server. One place sets a temporary `LOG_DIR` for every test.

## Acceptance criteria

- [ ] After `bun test` from the repository root, the application's own `logs` folder is unchanged
- [ ] `LOG_DIR` for tests is set in one place, not per test file, and a test that sets its own `LOG_DIR` still works
- [ ] The temporary folder is outside the repository, and the coverage threshold of the Libraries still applies
