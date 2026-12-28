# 16 — Rate limit at the gateway

- **Date:** 2026-12-28
- **Status:** deferred
- **Blocked by:** None — can start immediately
- **Source:** PRD, out of scope: rate limiting

## What to build

Before any production use, the API gateway limits `POST /auth/login` and `POST /auth/register`. Without it, passwords can be guessed.

## Acceptance criteria

- [ ] The gateway refuses repeated logins and registrations from one client
- [ ] The warning in the README is removed or names the gateway

## Status notes

- **Decision, 2026-12-28:** the limit stays in the gateway, as the PRD says, and gets no code in this repository. A limit for each email lets anyone lock a user out, and a limit for each IP counts all clients as one behind a gateway.
- Work starts when a gateway is chosen.
