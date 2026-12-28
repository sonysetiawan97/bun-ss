# 03 — Product rules in the domain

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/06-products-add-and-read.md`

## What to build

The rules for `sku`, `name` and `price` live in `domain/product.ts`. Add and Update apply them for every caller, and the HTTP schema reads the same limits.

## Acceptance criteria

- [ ] Add and Update refuse a product that breaks a rule, without HTTP, and store nothing
- [ ] The HTTP schema takes its limits from the domain
- [ ] The API Contract keeps the same limits

## Status notes

- **Review:** not run.
- **Checks** (all seven tickets together): typecheck pass (80 files); unit tests pass (257 of 257); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (121 of 121).
- **Limit:** The table still has no `CHECK` for these rules, so a write outside the application is not covered.
