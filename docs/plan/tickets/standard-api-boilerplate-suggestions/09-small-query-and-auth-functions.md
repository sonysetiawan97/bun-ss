# 09 — Smaller functions in query and token check

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestions in `docs/plan/tickets/standard-api-boilerplate/05-token-and-privilege-check.md`, `docs/plan/tickets/standard-api-boilerplate/07-products-list.md`, `docs/plan/tickets/standard-api-boilerplate/08-products-filter.md`

## What to build

`parseQuery` only combines the Filters, the Sort and the page. In both applications `secured` only combines the token check and the refusal. `Field.values` is named `allowed`, so that `values` means given values only.

## Acceptance criteria

- [ ] Filters and Sort are parsed in functions of their own
- [ ] Reading the token is a function of its own, in both applications
- [ ] `Field` has `allowed`, and `Filter` keeps `values`
- [ ] `openapi.json` of the Boilerplate does not change through this ticket

## Status notes

- **Review:** not run.
- **Checks** (tickets 08 to 15 together): typecheck and lint pass (85 files); unit tests pass (275 of 275); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (139 of 139).
