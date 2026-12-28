# 13 — One rule for each test

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestions in `docs/plan/tickets/standard-api-boilerplate/07-products-list.md`, `docs/plan/tickets/standard-api-boilerplate/08-products-filter.md`, `docs/plan/tickets/standard-api-boilerplate/09-products-update.md`, `docs/plan/tickets/standard-api-boilerplate/10-products-delete-and-restore.md`, `docs/plan/tickets/standard-api-boilerplate/11-auth-register-and-login.md`, `docs/plan/tickets/standard-api-boilerplate/13-auth-logout-and-terminate.md`

## What to build

A failing test names the rule that broke. Tests that checked several rules are split, and each recipe of List is a case of its own.

## Acceptance criteria

- [ ] List, recipes, Update, Soft Delete, register, login and Logout have one test for each rule
- [ ] No rule that was tested before is left out

## Status notes

- **Review:** not run.
- **Checks** (tickets 08 to 15 together): typecheck and lint pass (85 files); unit tests pass (275 of 275); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (139 of 139).
