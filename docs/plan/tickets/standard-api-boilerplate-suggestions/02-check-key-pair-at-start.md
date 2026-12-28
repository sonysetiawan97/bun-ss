# 02 — Check the key pair at start

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/11-auth-register-and-login.md`

## What to build

The Auth Service refuses to start when its public key does not belong to its private key. Without this, login succeeds and every service refuses the tokens.

## Acceptance criteria

- [ ] With a valid public key of another pair, the server does not start and names `JWT_PUBLIC_KEY`
- [ ] With a matching pair, it starts

## Status notes

- **Review:** not run.
- **Checks** (all seven tickets together): typecheck pass (80 files); unit tests pass (257 of 257); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (121 of 121).
