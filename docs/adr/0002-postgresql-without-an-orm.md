# PostgreSQL through Bun.sql, without an ORM

The applications use PostgreSQL through `Bun.sql`, with hand-written SQL behind repository interfaces. We gave up the convenience of an ORM to avoid the dependency and keep the queries visible. MySQL support was considered and dropped: it doubled every migration and integration test, with no project that needs it.

## Consequences

- Each record has one ID, a UUIDv7 made by the application. It is unique across services and ordered by time, so it needs no separate auto-increment number.
- Adding MySQL later touches only the repositories, the migrations and `query/sql`, but its larger `CHAR(36)` keys would reopen the question of a second, numeric ID.
