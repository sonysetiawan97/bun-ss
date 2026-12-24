# 13 — Logout and Terminate

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** 12 Refresh tokens
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

A user can end the Session on the current device, or all of their Sessions at once.

**Test seam:** seam A on the Auth Service, with PostgreSQL.

## Acceptance criteria

- [ ] After Logout, this device's refresh token answers `401`, and another device can still refresh
- [ ] After Terminate, no device of that user can refresh, and other users are not affected
- [ ] Both answer `200` with `data` as `null`, and `401` without a valid access token
- [ ] Ended Sessions are deleted from the database
- [ ] Repeating Logout with an access token that has not expired still answers `200`
- [ ] `openapi.json` is regenerated
