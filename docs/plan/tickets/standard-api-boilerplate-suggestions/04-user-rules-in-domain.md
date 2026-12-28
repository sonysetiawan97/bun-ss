# 04 — User rules in the domain

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/11-auth-register-and-login.md`

## What to build

The rules for the email and password of a new user live in `domain/user.ts`. `register` applies them for every caller, and the HTTP schema reads the same limits.

## Acceptance criteria

- [ ] `register` refuses a short password and a malformed or too long email, for every Role, and stores nothing
- [ ] The HTTP schema takes its limits from the domain
- [ ] The API Contract keeps the same limits

## Status notes

- **Review:** not run.
- **Checks** (all seven tickets together): typecheck pass (80 files); unit tests pass (257 of 257); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (121 of 121).
