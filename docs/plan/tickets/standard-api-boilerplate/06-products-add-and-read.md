# 06 — Add and Read products

- **Date:** 2026-12-24
- **Status:** ready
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
