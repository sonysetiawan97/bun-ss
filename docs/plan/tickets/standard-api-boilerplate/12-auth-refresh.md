# 12 — Refresh tokens

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** 11 Auth Service: register and login
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

A client exchanges its refresh token for a new pair of tokens and stays logged in while it is active. A stolen token that is used again ends the Session.

**Test seam:** seam A on the Auth Service, with PostgreSQL and the clock moved by `setSystemTime`; and seam B, the public imports of `auth`.

## Acceptance criteria

- [ ] Refresh answers with a new access token and a new refresh token, and the Session gets a new 30-day period
- [ ] The previous token used within 10 seconds answers `401`, and the Session continues
- [ ] The previous token used after 10 seconds answers `401` and ends the Session, so the newest token stops working too
- [ ] Of two refreshes sent at the same moment with the same token, exactly one succeeds and the Session continues
- [ ] An unknown or expired token answers `401`
- [ ] A changed Role appears in the next access token
- [ ] Both token durations follow their environment variables
- [ ] `openapi.json` is regenerated
