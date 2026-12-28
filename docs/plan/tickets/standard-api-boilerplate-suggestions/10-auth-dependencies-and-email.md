# 10 — Auth use cases: one dependencies object, one email form

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestions in `docs/plan/tickets/standard-api-boilerplate/11-auth-register-and-login.md`, `docs/plan/tickets/standard-api-boilerplate/12-auth-refresh.md`

## What to build

`login`, `refresh` and the routes take one `Dependencies` object. `normalizeEmail` in the domain gives the stored form of an email. The default Session duration in `@ss/auth` is one constant.

## Acceptance criteria

- [ ] `login` and `refresh` have two parameters
- [ ] Only `normalizeEmail` lower-cases an email
- [ ] The default duration is written once

## Status notes

- **Review:** not run.
- **Checks** (tickets 08 to 15 together): typecheck and lint pass (85 files); unit tests pass (275 of 275); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (139 of 139).
