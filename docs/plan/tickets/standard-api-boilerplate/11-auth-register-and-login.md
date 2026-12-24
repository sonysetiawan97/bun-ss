# 11 — Auth Service: register and login

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** 06 Add and Read products
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

The Auth Service runs as its own application with its own database. A visitor can register and log in, and the access token they receive works on the Boilerplate. It keeps the same layers, logging, API Contract and migrations as the Boilerplate, and the two never import each other.

**Test seam:** seam A on the Auth Service, with PostgreSQL; seam B, the public imports of `auth`; and seam C.

## Acceptance criteria

- [ ] Register answers `201` with `id`, `email` and `role`, and the new user is recorded as its own creator
- [ ] A password under 12 characters answers `400`; a taken email answers `409`, whatever its letter case
- [ ] Login answers with an access token and a refresh token, and stores one Session per login
- [ ] Only hashes of the password and the refresh token are stored
- [ ] A wrong password and an unknown email give the same `401` answer
- [ ] The access token is ES256, lasts 15 minutes by default, carries the user's `id`, Role and Session, and passes the `auth` Library's verification with the public key
- [ ] Login clears the user's expired Sessions
- [ ] After register and login, no password or token is in the log
- [ ] A script makes the first admin, and no endpoint can grant that Role
- [ ] The Auth Service does not start without a valid private or public key
- [ ] Both applications run at the same time on their default ports, and the Auth Service has its own `openapi.json` and `/docs`
