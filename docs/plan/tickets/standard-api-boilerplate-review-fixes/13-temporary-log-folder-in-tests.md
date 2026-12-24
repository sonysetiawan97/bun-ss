# 13 — Temporary log folder for all tests

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/04-logger.md`

## What to build

Running the tests no longer adds lines to the log folder of the development server. One place sets a temporary `LOG_DIR` for every test.

## Acceptance criteria

- [ ] After `bun test` from the repository root, the application's own `logs` folder is unchanged
- [ ] `LOG_DIR` for tests is set in one place, not per test file, and a test that sets its own `LOG_DIR` still works
- [ ] The temporary folder is outside the repository, and the coverage threshold of the Libraries still applies

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:hidden-side-effects] `bunfig.toml:2`: the preload applies only when `bun test` starts in the repository root. Bun does not read the root `bunfig.toml` from `apps/api`, so `bun test` there still writes to the `logs` folder of the development server, and nothing says so. `README.md` tells the reader to run every command from the root, so this is a limit and not a fault. Direction: state the limit in the comment of `test-setup.ts`.
- **Checks:** typecheck pass (24 files); tests pass (78 of 78); coverage 97.95% of lines and 99.02% of functions, threshold 0.7; acceptance 3 of 3 criteria met.
- uncovered: `packages/logger/src/index.ts` lines 41, 43-48, 50-51 (above the threshold); `apps/**` and `test-setup.ts` are excluded from coverage by `bunfig.toml`
- unverified: 0 criteria
