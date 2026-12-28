# 05 — An Actor or a clear error

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/06-products-add-and-read.md` and `docs/plan/tickets/standard-api-boilerplate/05-token-and-privilege-check.md`

## What to build

Handlers get the Actor from `requireActor`, which throws when there is none, instead of `getActor(request)!`. `getActor` stays for the log.

## Acceptance criteria

- [ ] No handler uses `getActor(request)!`
- [ ] A `public` route that needs an Actor answers `500`, and the log line names the route and the cause

## Status notes

- **Review:** not run.
- **Checks** (all seven tickets together): typecheck pass (80 files); unit tests pass (257 of 257); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (121 of 121).
- **Limit:** The mistake is found at the first request, not by the type check. That would need `@ss/http` to type the handler by `access`.
