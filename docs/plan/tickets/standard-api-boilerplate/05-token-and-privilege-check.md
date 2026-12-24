# 05 — Token and Privilege check

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** 02 Standard Request and Standard Response
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

The `auth` Library can verify an access token and check a Privilege, and the Boilerplate enforces the access that each route states. One middleware checks the token and hands the Actor to the use case; the use case checks the Privilege. Tests sign their own tokens with a test key, so no Auth Service is needed. Until `products` exists, routes made for the tests show the behaviour.

**Test seam:** seam B, the public imports of `auth`, and seam A, the HTTP API called with `fetch`.

## Acceptance criteria

- [ ] A route that is not `public` answers `401` when the token is missing, malformed, expired, signed with another key, or signed with another algorithm
- [ ] An HS256 token forged with the public key is rejected
- [ ] A `public` route answers normally without a token, and also with an invalid one
- [ ] A use case called without the needed Privilege is refused, and over HTTP that answers `403`
- [ ] The Boilerplate does not start without a valid `JWT_PUBLIC_KEY`
- [ ] If the logger ticket is done, `actorId` appears in the log line
- [ ] `jose` is the Library's only runtime dependency, and the Library uses no `Bun.*` API
- [ ] `auth` reaches 70% coverage of lines and functions, and falling below that fails the tests
