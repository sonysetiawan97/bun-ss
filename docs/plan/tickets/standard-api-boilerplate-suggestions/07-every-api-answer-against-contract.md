# 07 — Every API answer against the contract

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/05-token-and-privilege-check.md`, `docs/plan/tickets/standard-api-boilerplate/06-products-add-and-read.md` and `docs/plan/tickets/standard-api-boilerplate/11-auth-register-and-login.md`

## What to build

The API tests check every answer named in the Suggestions against its schema, as PRD requirement 38 asks. The request helpers of `apps/api` do it in one place.

## Acceptance criteria

- [ ] The helpers in `auth.test.ts` and `products.integration.test.ts` check every answer
- [ ] The answers of `/guarded` and of the refresh race are checked

## Status notes

- **Review:** not run.
- **Checks** (all seven tickets together): typecheck pass (80 files); unit tests pass (257 of 257); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (121 of 121).
