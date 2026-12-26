# Schemas: Standard API boilerplate and libraries

Companion of [PRD](../prd.md). The PRD holds the rules and the reasons; this file holds the data shape. Changes are logged in the PRD changelog.

Columns are `snake_case` in the database and `camelCase` in code and in the API, converted by the `transform` option of `Bun.sql`. This file uses the `camelCase` names.

`products` belongs to the database of `apps/api`; `users` and `sessions` belong to the database of `apps/auth`. No key or query crosses the two.

## Column types

| Type in this file | PostgreSQL |
|---|---|
| UUID | `uuid` |
| timestamp | `timestamptz(3)` |
| integer | `BIGINT` |
| string | `text` |
| enum | `text` with `CHECK` |

- Equality and uniqueness respect letter case, so `abc` and `ABC` are different `sku` values. Sort ignores letter case.
- `Bun.sql` returns a `BIGINT` as a string, so repositories convert it to a number.

Every `id` is a UUIDv7 made by the application ([ADR 0002](../adr/0002-postgresql-without-an-orm.md)). Serves PRD requirement 27.

## Audit Fields

Carried by `products` and `users`. Serves PRD requirement 27. The `By` columns hold the Actor's `id`, which the access token already carries, and have no foreign key.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `createdAt` | timestamp, UTC | no | - | |
| `createdBy` | UUID | no | - | `id` of the Actor |
| `updatedAt` | timestamp, UTC | no | - | equals `createdAt` at Add |
| `updatedBy` | UUID | no | - | equals `createdBy` at Add |
| `deletedAt` | timestamp, UTC | yes | `NULL` | set by Soft Delete, cleared by Restore |
| `deletedBy` | UUID | yes | `NULL` | set by Soft Delete, cleared by Restore |

## `products`

One row is one product, the example resource. Written by `apps/api`. Serves PRD requirements 23 to 27.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | UUID, PK | no | - | UUIDv7 |
| `sku` | string | no | - | unique |
| `name` | string | no | - | |
| `price` | integer | no | - | whole rupiah |
| `status` | enum | no | `draft` | `draft`, `active`, `sold` |
| Audit Fields | | | | see [Audit Fields](#audit-fields) |

**Keys:** `UNIQUE (sku)`, soft-deleted rows included, so that Restore never conflicts. `INDEX (deletedAt, createdAt, id)` serves List in its default order.

## `users`

One row is one person who can log in. Written by `apps/auth`. Serves PRD requirements 28 and 30.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | UUID, PK | no | - | UUIDv7 |
| `email` | string | no | - | unique; stored in lower case |
| `passwordHash` | string | no | - | from `Bun.password` |
| `role` | enum | no | `user` | `user`, `admin`; each service defines its Privileges in code |
| Audit Fields | | | | on registration, `createdBy` is the user's own `id` |

**Keys:** `UNIQUE (email)`.

## `sessions`

One row is one Session: one user's login on one device. Written by `apps/auth` through the storage interface of `auth`. Serves PRD requirements 18 to 20 and 29.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | UUID, PK | no | - | UUIDv7 |
| `userId` | UUID | no | - | |
| `refreshTokenHash` | string | no | - | hash of the current refresh token; the token itself is never stored |
| `previousTokenHash` | string | yes | `NULL` | hash of the token replaced by the latest refresh; recognises reuse |
| `refreshedAt` | timestamp, UTC | yes | `NULL` | time of the latest refresh; start of the 10-second window |
| `expiresAt` | timestamp, UTC | no | - | 30 days after login or the latest refresh |

Ended and expired rows are deleted, not soft-deleted.

**Keys:** `INDEX (userId)` serves Terminate and the clearing of expired Sessions. `INDEX (refreshTokenHash)` and `INDEX (previousTokenHash)` serve refresh.

**Relations:** `userId` → `users.id` (on delete cascade).
