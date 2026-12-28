# 11 — Narrow repository interfaces

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestions in `docs/plan/tickets/standard-api-boilerplate/08-products-filter.md`, `docs/plan/tickets/standard-api-boilerplate/09-products-update.md`, `docs/plan/tickets/standard-api-boilerplate/13-auth-logout-and-terminate.md`

## What to build

`ProductRepository.update` takes only what Update or Soft Delete writes. `removeAll` moves from the `SessionStore` of `@ss/auth` to the `SessionRepository` of the Auth Service.

## Acceptance criteria

- [ ] Changing the `id` or the add Audit Fields through `update` is a type error
- [ ] A store given to `@ss/auth` needs no `removeAll`
- [ ] The comment on `list` says that the count follows the Filters

## Status notes

- **Review:** not run.
- **Checks** (tickets 08 to 15 together): typecheck and lint pass (85 files); unit tests pass (275 of 275); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (139 of 139).
