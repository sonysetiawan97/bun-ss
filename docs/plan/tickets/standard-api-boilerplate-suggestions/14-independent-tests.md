# 14 — Independent and simpler tests

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestions in `docs/plan/tickets/standard-api-boilerplate/06-products-add-and-read.md`, `docs/plan/tickets/standard-api-boilerplate/08-products-filter.md`, `docs/plan/tickets/standard-api-boilerplate/10-products-delete-and-restore.md`, `docs/plan/tickets/standard-api-boilerplate/11-auth-register-and-login.md`, `docs/plan/tickets/standard-api-boilerplate/12-auth-refresh.md`

## What to build

A failing test does not disturb the next one, and tests sit next to the file they test.

## Acceptance criteria

- [ ] The clock is reset in `afterEach`
- [ ] The tests of `login` share no Session
- [ ] `restore.ts` and `hard-delete.ts` have their own test files, and the List tests are in `list.test.ts`
- [ ] No unit test reads the SQL text
- [ ] The test of the 10-second window writes no Session by hand, and the helper that also sends Restore is named `callProduct`

## Status notes

- **Review:** not run.
- **Checks** (tickets 08 to 15 together): typecheck and lint pass (85 files); unit tests pass (275 of 275); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (139 of 139).
