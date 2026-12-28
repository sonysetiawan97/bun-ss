# 06 — Add and Read products

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-26 · bun-ss@uncommitted
- **Blocked by:** 03 API Contract and documentation page, 04 Logger, 05 Token and Privilege check
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

A logged-in user can Add a product and Read it back, stored in PostgreSQL with its Audit Fields. `products` replaces `greetings`, which is removed. This ticket also brings the first migration, the database for integration tests, and the Roles with all `products` Privileges.

**Test seam:** seam A, the HTTP API called with `fetch`, on PostgreSQL, and seam C, the use cases with in-memory repositories.

## Acceptance criteria

- [ ] `POST /products` answers `201` and `GET /products/:id` answers `200`, both as described in the API list
- [ ] Leaving out `status` stores `draft`
- [ ] The `id` is a UUIDv7, and the add and update Audit Fields hold the time and the Actor
- [ ] A taken `sku` answers `409`; `abc` and `ABC` are different `sku` values
- [ ] A price beyond 32 bits is stored and returned as the same number
- [ ] Reading an unknown product answers `404`
- [ ] For every route that names a Privilege, a test calls it with a Role that lacks it and expects `403`; later routes are covered without extra work
- [ ] `bun run db:migrate`, `db:rollback` and `db:status` work, and the application never migrates at start
- [ ] `bun run test:integration` starts PostgreSQL 18 through Docker Compose and builds its database from the migrations
- [ ] `bun run test` passes with Docker stopped
- [ ] `greetings` is gone, and `openapi.json` is regenerated

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 5 Suggestions.
- **Suggestion** [ddd:invariants] `apps/api/src/infrastructure/http/products.ts:15`: the rules of a product (`sku` and `name` are not empty, `price` is a whole number of at least 0) exist only in the HTTP schema. A caller of `add` outside HTTP can store an empty `sku` or a negative `price`, and the table has no `CHECK` for them either. Direction: state these rules once in `domain/product.ts`, where every write path passes, before Update adds a second one.
- **Suggestion** [clean:error-handling] `apps/api/src/infrastructure/http/products.ts:68` and `:78`: both handlers write `getActor(request)!`. If such a route is changed to `public`, the `!` hides the missing Actor from the type check, and the request answers `500`. Each later `products` route will repeat it. Direction: give handlers a function that returns an Actor or throws, and keep the optional one for the log.
- **Suggestion** [clean:tests] `apps/api/src/infrastructure/products.integration.test.ts:72`, `:73`, `:86` and `:88`: these answers are read without `checkContract`, while the other tests in the file use it. PRD requirement 38 says that API tests check every response against its schema. Direction: read them through `checkContract` too.
- **Suggestion** [clean:comments] `apps/api/index.test.ts:6`: the new `databaseUrl` constant separates the comment about `cwd` from `start`, the function it explains, so it now reads as a comment on the URL. Direction: move that line back above `start`.
- **Suggestion** [clean:tests] `apps/api/src/infrastructure/docs.test.ts:65`: the sample product is built from three spread object literals that have no meaning of their own. Direction: write one plain object.
- **Checks:** typecheck pass (39 files); tests pass (127 of 127); coverage 100% of lines and functions, threshold 70%; acceptance 11 of 11 criteria met.
- uncovered: none
- unverified: 0 criteria. The test step did not run `bun run test:integration`; the acceptance step ran it, with 9 of 9 passing. For the criterion on Docker, only the project's database was stopped and `DOCKER_HOST` pointed to a socket that does not exist, because other containers use the Docker daemon.
