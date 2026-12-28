# PRD: Standard API boilerplate and libraries

## Problem

Every new microservice starts by rebuilding the same parts: request validation, response shape, logging, filtering, sorting, authentication and the standard operations on a resource. Each service ends up doing them slightly differently, and none of that work can be carried to the next one.

## Goals / Non-Goals

**Goals**

- A Boilerplate with clean architecture that shows every standard operation on one example resource, `products`. It is copied for every new service.
- An Auth Service that runs once and issues tokens for all other services.
- Four Libraries that can each be installed on its own in any project: `http`, `logger`, `query` and `auth`.
- An API Contract that cannot drift from the code. This has priority.

**Non-Goals for version 0.0.1**

- Access for third parties through API keys.
- Rate limiting. Without it, passwords can be guessed through the login endpoint, so it must be added before any production use, preferably in an API gateway.
- CORS.
- An API gateway, a message broker and calls between services.
- Publishing the public key through an endpoint (JWKS).
- Record ownership: every user may update every product.
- Detecting two users changing the same record at once. The last change wins.
- Publishing to npm.
- Password reset, email verification and Google login.
- Listing active devices, and ending one other device remotely.
- OR across different fields, and full-text search.

## Users / Actors

- **Project developer**: copies the Boilerplate or installs a Library. For now this is the owner's personal projects only.
- **API client**: a web, mobile or server application that calls the API.
- **`user`**: the Role every registration receives.
- **`admin`**: the Role that can also Restore and Hard Delete. The first admin is made by a script, not through the API.

## Requirements

### Structure

1. The repository is a Bun workspaces monorepo: the Boilerplate in `apps/api`, the Auth Service in `apps/auth`, the Libraries in `packages/http`, `packages/logger`, `packages/query` and `packages/auth`. See [architecture/structure.md](architecture/structure.md).
2. Packages are named `@ss/http`, `@ss/logger`, `@ss/query` and `@ss/auth`. Both applications and all Libraries are at version `0.0.1`, and their versions always rise together.
3. No Library depends on another Library. Only the applications wire them together. The applications never import each other and never share a database ([ADR 0005](adr/0005-separate-auth-service-with-asymmetric-tokens.md)).
4. Libraries use web-standard APIs only, except `logger/file` ([ADR 0001](adr/0001-libraries-use-web-standard-apis.md)). The only runtime dependency of any Library is `jose`, in `auth`.
5. Each application keeps the layers `domain`, `application` and `infrastructure`, with dependencies pointing inward only. Use cases know repository interfaces, never the database.

### `http`

6. Standard Request validates the body, path parameters and query string with any validator that implements Standard Schema, and carries a request ID. The ID comes from the `X-Request-Id` header when it has 1 to 128 letters, digits, `-`, `_` or `.`; otherwise a new one is made. The applications use Zod. Request bodies are not wrapped.
7. Every JSON endpoint answers with the Standard Response, and the HTTP status keeps its meaning. There is no `success` or `statusCode` field. `GET /openapi.json` and `GET /docs` are the only exceptions. See [architecture/api-list.md#standard-response](architecture/api-list.md#standard-response).
8. Errors use one fixed list of codes. See [architecture/api-list.md#error-codes](architecture/api-list.md#error-codes). Details of an unexpected error go to the log only, never to the client.
9. The `http/openapi` entry generates an OpenAPI 3.1 document from route definitions ([ADR 0004](adr/0004-api-contract-generated-from-code.md)).

### `logger`

10. The logger writes one JSON object per line, with levels `debug`, `info`, `warn` and `error` and context fields. The portable `logger` entry accepts any destination.
11. The `logger/file` entry writes to `logs/{yy}/{mm}/{dd}/log`, for example `logs/26/12/24/log`, relative to the application folder. `LOG_DIR` changes the location. Dates are UTC. Old files are not deleted.
12. Each application logs to the file and to stdout. If the file cannot be written, the application keeps running and reports to stderr.
13. Each request produces one line with `time`, `level`, `message`, `requestId`, `method`, `path`, `status`, `durationMs` and `actorId`. Status 5xx logs as `error`, 4xx as `warn`, the rest as `info`. Bodies, query strings and headers are never logged.

### `query`

14. The Library parses Filter, Sort and pagination from the query string by the rules in [architecture/api-list.md#filter-sort-and-pagination](architecture/api-list.md#filter-sort-and-pagination). Each endpoint declares which fields may be filtered and sorted.
15. The `query/sql` entry turns the parsed result into SQL text and parameters for PostgreSQL, usable with any driver.
16. The Library describes its parameters for the API Contract without depending on `http`; the application connects the two.

### `auth`

17. Access tokens are JWTs signed with ES256, valid for 15 minutes and verified without a database query or a call to another service. Only the Auth Service holds the private key; other services hold the public key. Verification accepts ES256 only. An application refuses to start when its key is missing or invalid.
18. Refresh tokens are random strings, not JWTs, and belong to a stored Session, one per device ([ADR 0003](adr/0003-stateless-access-tokens-with-stored-sessions.md)). The Library reaches storage through an interface.
19. Each refresh issues a new refresh token, invalidates the old one and starts a new 30-day period.
20. Reusing an old refresh token ends its Session, because it may be stolen. During the first 10 seconds after a refresh the old token is only rejected, so that two tabs refreshing together do not log the user out.
21. All token durations are configurable.
22. The Library provides the function that checks a Privilege.

### Applications

23. `products` replaces `greetings` and offers Add, List, Read, Update, Soft Delete, Restore and Hard Delete. See [architecture/api-list.md](architecture/api-list.md) and [architecture/schemas.md#products](architecture/schemas.md#products).
24. Update changes only the fields that were sent.
25. Soft Delete hides a record from ordinary List and Read. Restore clears its deletion fields. Hard Delete accepts only a soft-deleted record.
26. List shows only soft-deleted records with `deleted=true`, which requires the `products:restore` Privilege.
27. Every record has one `id`, a UUIDv7 made by the application. Every resource table carries the Audit Fields. Add fills the update fields with the same values as the add fields.
28. The Auth Service lets users register and log in with email and password. Passwords have at least 12 characters and are hashed with `Bun.password`. Email addresses are stored in lower case. Registration always gives the Role `user` and records the new user as its own creator.
29. Logout ends the current Session, identified by the Session ID inside the access token. Terminate ends all of the user's Sessions. Ended Sessions are deleted, and a user's expired Sessions are cleared at login.
30. Every `products` endpoint requires login. The Auth Service gives each user a Role and puts it in the access token; each service defines in code which Privileges that Role has there. Use cases check them, so the rules also hold outside HTTP:

    | Privilege | `user` | `admin` |
    |---|---|---|
    | `products:add`, `products:list`, `products:read`, `products:update`, `products:soft-delete` | yes | yes |
    | `products:restore`, `products:hard-delete` | no | yes |

31. Each application has its own PostgreSQL database, set by its `DATABASE_URL` ([ADR 0002](adr/0002-postgresql-without-an-orm.md)).
32. Migrations are plain SQL run with `dbmate`, in each application's `db/migrations`. They run as a separate command, never at application start.

### API Contract

33. Each route is defined once with its request schema, response schema and access: `public`, `authenticated` or a Privilege. A route without a stated access fails the type check. That definition drives validation, types and the API Contract.
34. Each application has its own `openapi.json`, generated and committed.
35. `GET /openapi.json` serves the API Contract and `GET /docs` shows it in Swagger UI, loaded from a CDN at a pinned version. Both are open without login, and answer `404` when `NODE_ENV` is `production`.

### Access

39. One middleware in the HTTP layer checks the token of every route that is not `public`, and answers `401` when it is missing or invalid. Privileges are checked in the use case, which answers `403`.
40. Any service may have `public` routes. The middleware does not read a token there, even when one is sent, so every caller gets the same answer. Their responses leave out the Audit Fields. In 0.0.1 the `public` routes are register, login, refresh and the documentation endpoints.

### Tests

36. `bun run test` runs unit tests without a database. `bun run test:integration` runs the `query/sql` and API tests against PostgreSQL through Docker Compose. The API tests start from the migrations and cover the repositories, which have no tests of their own. The Boilerplate's tests sign tokens with a test key, so they never need the Auth Service.
37. Library coverage below 70% of lines or functions fails the tests. The applications have no threshold.
38. API tests check every response against its schema. Responses are not validated in production.

## Acceptance Criteria

1. Each Library installs and passes its unit tests without the other Libraries or the applications.
2. No Library source uses `Bun.*`, and only `logger/file` imports `node:fs`.
3. `bun run test` passes with Docker stopped.
4. `bun run test:integration` passes against PostgreSQL.
5. Changing a route's schema without regenerating `openapi.json` makes a test fail.
6. A List sorted on a field containing `NULL` returns those records last, ascending and descending, and repeating the request gives the same order.
7. A Filter on an undeclared field, with an operator its type does not allow, or with a value of the wrong type answers `400 INVALID_QUERY` and names the parameter.
8. A soft-deleted product answers `404` on Read, is absent from List, appears with `deleted=true` for an `admin`, and is readable again after Restore.
9. Hard Delete and Restore on a product that is not soft-deleted answer `409`.
10. A `user` calling Restore, Hard Delete or List with `deleted=true` gets `403`. A request without a token gets `401`.
11. Reusing an old refresh token more than 10 seconds after its refresh ends the Session, so the newest refresh token stops working too.
12. After Logout on one device, a second device can still refresh. After Terminate, neither can.
13. After a login request, neither the password nor any token appears in the log file.
14. The Auth Service does not start without a valid `JWT_PRIVATE_KEY`, and the Boilerplate does not start without a valid `JWT_PUBLIC_KEY`.
15. With an unwritable `LOG_DIR`, requests still succeed and stderr reports the failure.
16. In production, `GET /docs` and `GET /openapi.json` answer `404`.
17. With both applications running, the Boilerplate accepts a token issued by the Auth Service. It rejects one signed with another key or another algorithm.
18. A request with a valid `X-Request-Id` gets the same value back in `meta.requestId` and in the log line.
19. A `public` route answers normally without a token, and also with an invalid one.

## Constraints / Assumptions

- Both applications run on Bun. Libraries must also run on Node, Deno and edge runtimes, except `logger/file` where there is no filesystem.
- After a Session ends, an access token already issued keeps working for up to 15 minutes.
- Tokens travel in the JSON body, so a web client must store the refresh token itself. That exposes it to XSS more than an `HttpOnly` cookie would.
- Offset pagination becomes slow on distant pages of large tables. This is accepted.
- No `public` route adds or changes a record that has Audit Fields, except register, where the new user is its own Actor. The first one that does must decide which Actor to record.
- Changing a Privilege requires a deploy. A changed Role takes effect at the next refresh.
- The build order is the Libraries and the Boilerplate first, then the Auth Service, both within 0.0.1.
- `/docs` needs internet access to load.
- While the version is `0.0.x`, any API may change at any time.

## Companion Docs

- [Schemas](architecture/schemas.md): tables, columns, keys
- [API list](architecture/api-list.md): endpoints, Standard Response, error codes, Filter and Sort rules
- [Structure](architecture/structure.md): folders, Library entries, dependency direction
- [Tech stack](architecture/tech-stack.md): tools, versions, environment variables

## Changelog

<!-- newest first -->

- **2026-12-28**: A packed Library also ships JavaScript and type declarations, because Node does not run TypeScript inside `node_modules`. No requirement changed: the platform section already asked for Node. `structure.md` updated.
- **2026-12-28**: Add refuses an unknown field with `400`, as Update already did, so that a misspelled field is not silently lost. The Auth Service refuses to start when its two keys do not belong together. No requirement changed. `api-list.md` updated.
- **2026-12-26**: `sessions` gets an index on `refreshTokenHash` and on `previousTokenHash`, so that the public refresh endpoint does not scan the table. `schemas.md` updated.
- **2026-12-24**: Applications are unscoped and only Libraries use `@ss/`, so `apps/auth` cannot take the name of `@ss/auth`. Architecture structure doc updated.
- **2026-12-24**: Scope cut: PostgreSQL only, because no project needs MySQL and it doubled every migration and test. One UUIDv7 `id` replaces the pair of `id` and `uuid`. The criterion that removed `apps/auth` is dropped, since requirement 3 already covers it. Requirements 15, 27, 31, 32 and 36 and criteria 4 and 6 revised; ADR 0002 rewritten, architecture docs and spec updated.
- **2026-12-24**: `public` routes are in scope for every service, because the token check is one middleware that they skip. Requirements 39 and 40 and criterion 20 added, requirement 33 shortened.
- **2026-12-24**: New context: the Boilerplate is for microservices. Login moves to a separate Auth Service, access tokens change from HS256 to ES256, request IDs pass between services, and every route states its access. `products` without a token and API keys for third parties are out of scope. Requirements 1, 3, 5, 6, 17, 28 and 30 to 36 revised, criteria 17 to 19 added; ADR 0005 added, ADRs 0002 and 0003, the four architecture docs and the spec updated.
- **2026-12-24**: Settled the remaining technical points before the spec: internal `id` plus public `uuid` for faster indexes and a possible later cursor, column types, text comparison, foreign keys, indexes, token duration variables and migration commands. Repositories are tested through the API only. Requirements 27 and 36 revised; ADR 0002 and all four architecture docs updated.
- **2026-12-24**: Settled the 14 points left open by the first version: `products` Filter and Sort fields, default `status`, password and email rules, update fields at Add, response bodies, Logout by Session ID, columns for refresh token reuse, `snake_case` columns, database versions, source layout, Libraries allowed in `application`, integration test names, production switch, and registration input. Requirements 27, 28, 29 and 35 revised; all four architecture docs updated.
- **2026-12-24**: Moved the four companion docs to `docs/architecture/`, to keep them together and apart from the PRD. Content unchanged.
- **2026-12-24**: Added `structure.md` and `tech-stack.md`, because the folder layout and the chosen tools had no home of their own. No requirement changed.
- **2026-12-24**: First version, with `schemas.md` and `api-list.md`. Records the grilling session on the standard API boilerplate and its four Libraries.
