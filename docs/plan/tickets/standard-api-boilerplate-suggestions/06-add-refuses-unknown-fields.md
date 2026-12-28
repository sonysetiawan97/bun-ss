# 06 — Add refuses unknown fields

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/09-products-update.md`

## What to build

Add answers `400` to a field that is not part of a new product, as Update already does.

## Acceptance criteria

- [ ] Add with an unknown field, or one the caller cannot set, answers `400 VALIDATION_ERROR`
- [ ] `openapi.json` is regenerated, and the API list states the rule

## Status notes

- **Review:** not run.
- **Checks** (all seven tickets together): typecheck pass (80 files); unit tests pass (257 of 257); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (121 of 121).
