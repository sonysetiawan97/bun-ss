# 12 — Accurate comments, and tables in one place

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestions in `docs/plan/tickets/standard-api-boilerplate/06-products-add-and-read.md`, `docs/plan/tickets/standard-api-boilerplate/08-products-filter.md`, `docs/plan/tickets/standard-api-boilerplate/14-readme-and-final-check.md`

## What to build

The comments on the List query and on `cwd` in `apps/api/index.test.ts` say what the code does, where it does it. The README links to the settings and route tables instead of repeating them.

## Acceptance criteria

- [ ] The README has no copy of either table
- [ ] Every setting is in `tech-stack.md`, and every route in `api-list.md`

## Status notes

- **Review:** not run.
- **Checks** (tickets 08 to 15 together): typecheck and lint pass (85 files); unit tests pass (275 of 275); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (139 of 139).
