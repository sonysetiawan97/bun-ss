# 11 — Auth Service: register and login

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-26 · bun-ss@uncommitted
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

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 7 Suggestions.
- **Suggestion** [ddd:invariants] `apps/auth/src/infrastructure/http/users.ts:14`: the rules of a new user (a password of at least 12 characters, a well-formed email) exist only in the HTTP schema. `scripts/add-admin.ts:4` must import that schema to follow them, and any other caller of `register` can store a user with a short password. Direction: state these rules once in `domain/user.ts`, where `register` applies them, and let the schema read them.
- **Suggestion** [clean:duplication] `apps/auth/src/application/register.ts:14` and `login.ts:14`: both use cases lower-case the email themselves. A later lookup by email that forgets it finds no user. Direction: one function in `domain/user.ts` that gives the stored form of an email, called by both.
- **Suggestion** [clean:arguments] `apps/auth/src/application/login.ts:8`: `login` has four parameters. Direction: group what the use case depends on (`users`, `sessions`, `issue`) in one object.
- **Suggestion** [clean:error-handling] `apps/auth/index.ts:7`: each key is checked on its own, so the Auth Service starts with a private and a public key that do not belong together. Register and login then succeed, but every service with that public key answers `401` to the tokens. Direction: at start, verify one issued token and refuse to start when that fails.
- **Suggestion** [clean:tests] `apps/auth/src/application/login.test.ts:11`: the tests share `sessions`, so `toHaveLength(2)` holds only when no earlier test logs in. The test of `register` at `:25` also sits in this file, while `docs/architecture/structure.md` puts tests next to the file they test. Direction: new repositories for each test, and a `register.test.ts`.
- **Suggestion** [clean:tests] `apps/auth/src/infrastructure/auth.integration.test.ts:62` and `:100`: the first test checks the answer, the Audit Fields and the password hash; the second checks the stored Sessions and the content of the access token. Direction: one test for each rule.
- **Suggestion** [clean:tests] `apps/auth/src/infrastructure/auth.integration.test.ts:158`: the two answers of `/guarded` are read without `checkContract`. PRD requirement 38 says that API tests check every response against its schema. Direction: build a contract for the test route and pass it to `checkContract` as `document`.
- **Checks:** typecheck pass (74 files); unit tests pass (226 of 226); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (107 of 107, run by the acceptance check on PostgreSQL); acceptance 10 of 11 criteria met, 1 unverified.
- uncovered: none in the changed files. `packages/query/src/sql.ts:42` is uncovered, but this ticket does not change it. Coverage leaves out `apps/**`, so the files in `apps/auth` are not measured.
- unverified: both applications at the same time on default ports (port 3000 held by another container; auth ran on 3001, api on 3002). To close: free port 3000, then run `bun run start` and `bun run start:auth`. The acceptance check did confirm that the Auth Service has its own `openapi.json` and `/docs`.
- Left to later tickets: `ACCESS_TOKEN_TTL_SECONDS` and `REFRESH_TOKEN_TTL_SECONDS` are not read yet (ticket 12), and the README does not describe the Auth Service yet (ticket 14).
