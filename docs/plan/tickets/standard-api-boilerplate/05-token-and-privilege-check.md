# 05 — Token and Privilege check

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-26 · bun-ss@uncommitted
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

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 3 Suggestions.
- **Suggestion** [clean:tests] `apps/api/src/infrastructure/auth.test.ts:78`, `:100` and `:110`: the three tests of successful answers read the status or the body without `checkContract`, while the tests of `401` and `403` in the same file use it. PRD requirement 38 says that API tests check every response against its schema. Direction: read these bodies through `checkContract(res, method, path, document)` too.
- **Suggestion** [clean:error-handling] `apps/api/src/infrastructure/auth.ts:15`: `getActor` gives `undefined` for a `public` route, so every handler of a protected route must write `getActor(request)!`, as `auth.test.ts:24` and `:32` do. If such a route is changed to `public`, the `!` hides the missing Actor from the type check. Direction: give handlers a function that returns an Actor or throws, and keep the optional one for the log.
- **Suggestion** [clean:function-size] `apps/api/src/infrastructure/auth.ts:23`: `handle` reads the header, verifies the token, stores the Actor, and turns a refusal of the use case into `403`. Direction: extract the authentication of a request and the answer to a `ForbiddenError` into two named functions.
- **Checks:** typecheck pass (30 files); tests pass (123 of 123); coverage 100% of lines and functions, threshold 70%; acceptance 8 of 8 criteria met.
- uncovered: none
- unverified: 0 criteria.
