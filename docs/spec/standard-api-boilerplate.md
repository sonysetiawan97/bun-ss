# Spec: Standard API boilerplate and libraries

Source: the grilling session of 2026-12-24 and [the PRD](../prd.md). Terms follow [GLOSSARY.md](../../GLOSSARY.md). Exact shapes live in [schemas](../architecture/schemas.md), [API list](../architecture/api-list.md), [structure](../architecture/structure.md) and [tech stack](../architecture/tech-stack.md); this spec does not repeat them.

## Problem Statement

A developer who starts a new microservice rebuilds the same parts each time: request validation, response shape, logging, Filter and Sort, authentication, and the standard operations on a resource. Each service does them slightly differently, API clients cannot rely on one contract, and nothing can be carried over to the next service.

## Solution

A Boilerplate that a developer copies to start a service, with every standard operation working on an example resource, `products`. A separate Auth Service runs once, handles login and issues the tokens that every other service verifies on its own. The parts that are the same everywhere are four Libraries, `http`, `logger`, `query` and `auth`, which can also be installed one at a time in any other project. The API Contract is generated from the same definitions that validate requests, so it always matches the code.

## User Stories

Starting a project

1. As a project developer, I want to copy a working Boilerplate, so that I start from running code instead of an empty folder.
2. As a project developer, I want clear layers with one direction of dependency, so that I know where new code belongs.
3. As a project developer, I want an example resource with every standard operation, so that I can add my own by following it.
4. As a project developer, I want migrations as plain SQL, so that I can read exactly what changes.
5. As a project developer, I want an application to refuse to start without a valid key, so that I cannot deploy an unsafe setup by mistake.
6. As a project developer, I want a script that makes the first admin, so that no API endpoint can grant that Role.
7. As a project developer, I want a new service to carry no login code or user tables, so that users live in one place only.
8. As a project developer, I want to verify tokens with a public key, so that a leaked service cannot forge them.
9. As a project developer, I want to remove or replace the Auth Service without changing the Boilerplate, so that I am not tied to it.
10. As a project developer, I want every route to state who may call it, so that none is open by accident.
11. As a project developer, I want to mark a route `public`, so that it can be called without a token.

Using a Library alone

12. As a project developer, I want to install one Library without the others, so that I take only what I need.
13. As a project developer, I want the Libraries to run on Bun, Node, Deno and edge runtimes, so that they are not tied to one project's choice.
14. As a project developer, I want to use the validator I already have, so that a Library does not force one on me.
15. As a project developer, I want Filter and Sort turned into safe SQL for my own driver, so that I do not write the part most open to SQL injection.
16. As a project developer, I want token logic separate from user storage, so that I can keep my own user table.

Calling the API

17. As an API client, I want every response in one shape, so that I handle success and failure in one place.
18. As an API client, I want fixed error codes and the name of the wrong field, so that I can show a useful message.
19. As an API client, I want a request ID in every response, so that a problem can be found in the logs.
20. As an API client, I want an interactive documentation page, so that I can learn and try the API.
21. As an API client, I want the API Contract to match the real responses, so that code generated from it works.

Working with products

22. As a `user`, I want to Add a product, so that it is stored.
23. As a `user`, I want to leave out `status`, so that a new product starts as a draft.
24. As a `user`, I want to be told when a `sku` is taken, so that I can choose another.
25. As a `user`, I want to Read one product, so that I see its details.
26. As a `user`, I want to List products page by page, so that a long list stays manageable.
27. As a `user`, I want to combine Filters, so that I find the products I need.
28. As a `user`, I want to Sort by several fields, so that the order suits my task.
29. As a `user`, I want a clear error for a wrong Filter, so that I do not mistake it for an empty result.
30. As a `user`, I want to Update only the fields I send, so that the others stay as they are.
31. As a `user`, I want to Soft Delete a product, so that it disappears without being lost.
32. As an `admin`, I want to List soft-deleted products, so that I can find one to Restore or remove.
33. As an `admin`, I want to Restore a product, so that a mistake can be undone.
34. As an `admin`, I want to Hard Delete a soft-deleted product, so that its data is gone.
35. As an `admin`, I want Hard Delete refused on a product that is not soft-deleted, so that one wrong call cannot destroy data.
36. As an `admin`, I want to see who added, last updated and soft-deleted a record, so that changes can be traced.

Logging in

37. As a visitor, I want to register with email and password, so that I can use the API.
38. As a `user`, I want to log in on several devices, so that each works on its own.
39. As a `user`, I want to stay logged in while I am active, so that I do not type my password often.
40. As a `user`, I want to Logout on one device, so that my other devices stay logged in.
41. As a `user`, I want to Terminate all Sessions, so that a lost device loses access.
42. As a `user`, I want a stolen refresh token to end the Session when it is reused, so that a thief cannot keep access.
43. As a `user`, I want two open tabs to refresh at the same time without logging me out, so that normal use is not punished.

Running it

44. As a project developer, I want one log line per request, so that I can follow what happened.
45. As a project developer, I want a request ID to pass from service to service, so that I can follow one request through all their logs.
46. As a project developer, I want log files in dated folders, so that I can find a day quickly.
47. As a project developer, I want passwords and tokens kept out of the log, so that a log file is safe to open.
48. As a project developer, I want the API to keep working when the log cannot be written, so that a full disk does not stop the service.

Changing it

49. As a project developer, I want fast tests that need no database, so that I run them often.
50. As a project developer, I want the API tested against a real database, so that wrong SQL is found before release.
51. As a project developer, I want a test to fail when the API Contract changes without being regenerated, so that every contract change is seen in review.

## Implementation Decisions

**Structure**

- Bun workspaces monorepo with the Boilerplate, the Auth Service and four Libraries. No Library depends on another; the applications wire them together.
- The two applications never import each other and never share a database ([ADR 0005](../adr/0005-separate-auth-service-with-asymmetric-tokens.md)). The Boilerplate owns `products`; the Auth Service owns users and Sessions.
- Libraries use web-standard APIs only ([ADR 0001](../adr/0001-libraries-use-web-standard-apis.md)). `jose`, in `auth`, is their only runtime dependency. Standard Schema is used as types only.
- The application layer may import only `query` and `auth`. It defines the repository interfaces; the infrastructure layer implements them with `Bun.sql`.
- `products` replaces the existing `greetings` example, which is removed.

**`http`**

- A route is defined once: method, path, request schemas, response schema and access. Access is `public`, `authenticated` or a Privilege, and leaving it out is a type error. One middleware in the HTTP layer checks the token and skips `public` routes, where a token is not read at all. `Bun.serve` has no middleware of its own, so this is a function wrapped around each route handler. Validation, types and the API Contract all come from that definition ([ADR 0004](../adr/0004-api-contract-generated-from-code.md)).
- The request ID comes from a well-formed `X-Request-Id` header, or is made new.
- The Library builds the Standard Response and holds the fixed list of error codes. Unexpected errors become `INTERNAL_ERROR` without detail.
- The contract generator is a separate entry. It reads JSON Schema from the validator through Standard Schema. The applications use Zod.

**`logger`**

- The main entry takes a destination from the caller. The file destination is a separate entry, because it is the only part that needs a filesystem.
- Each application sends each line to the dated file and to stdout, and reports a failed file write to stderr.

**`query`**

- An endpoint declares its fields with their type, whether each may be filtered and sorted, and the database column.
- Parsing gives plain data, or a list of errors that the application turns into `INVALID_QUERY`.
- The SQL entry gives text and parameters for PostgreSQL. Values are always parameters, and column names come only from the declaration, never from the request.
- The SQL entry places `NULL` last, sorts text without regard to letter case, and adds `id` as the last Sort field.
- The Library describes its own parameters; the application adds them to the API Contract.

**`auth`**

- Issuing and verifying are separate, so a service that only verifies needs only the public key. Verification accepts ES256 only.
- Access tokens are ES256 JWTs that carry the user's `id`, the Role and the Session's `id`. The Role changes in a token only at the next refresh.
- Refresh tokens are random strings. Storage is an interface that the Auth Service implements ([ADR 0003](../adr/0003-stateless-access-tokens-with-stored-sessions.md)).
- A Session remembers the hash of its current refresh token, the hash of the one before it, and the time of the latest refresh. The previous token within 10 seconds is rejected; after that it also ends the Session.
- The Privilege check is a function in the Library. The Auth Service assigns the Role; each service maps Roles to its own Privileges in its domain layer, and use cases call the check.

**Data**

- Every record has one `id`, a UUIDv7 made by the application ([ADR 0002](../adr/0002-postgresql-without-an-orm.md)).
- Audit Fields store the Actor's `id` from the token, without a foreign key, because users live in another service's database.
- Migrations run as a separate command.

## Testing Decisions

A good test here calls the code the way its real caller does and checks what that caller can observe. It does not check SQL text, private functions or which internal function was called.

| Seam | What it proves | Database |
|---|---|---|
| **A. HTTP API**: a real server called with `fetch` | endpoints, Privileges, Sessions, repositories, migrations, log output, API Contract | PostgreSQL |
| **B. Public imports of each Library** | the rules of `http`, `logger`, `query` and `auth` | only for `query/sql` |
| **C. Use cases with in-memory repositories** | business rules and Privileges outside HTTP | none |

- Seam A applies to each application on its own. The Boilerplate's tests sign tokens with a test key and never need the Auth Service. The Auth Service's tests check that a token it issues passes the `auth` Library's verification with the public key and carries the user's `id`, Role and Session. Both applications use that same verification, so no test needs both of them.
- Repositories have no tests of their own; seam A runs them.
- `query/sql` runs its SQL on PostgreSQL and checks the records returned.
- For every route that names a Privilege, an API test calls it with a Role that lacks it and expects `403`, so the route definition and the use case cannot disagree.
- API tests check every response against its schema, and one test compares the generated API Contract with the committed file.
- Time-based rules are tested by moving the clock with `setSystemTime` from `bun:test`.
- Library coverage must reach 70% of lines and functions. The applications have no threshold.
- Prior art: the existing routes test starts a real server on a free port, which is seam A; the existing greeting use case test is close to seam C.

## Out of Scope

- MySQL, and any other database.
- Access for third parties through API keys.
- An API gateway, a message broker and calls between services.
- Publishing the public key through an endpoint (JWKS).
- Rate limiting. The login endpoint is open to password guessing until it is added, so it must come before production.
- CORS.
- Record ownership, and detecting two users changing the same record at once.
- Publishing to npm, and separate versions per Library.
- Password reset, email verification and Google login.
- Listing active devices, and ending one other device remotely.
- OR across different fields, full-text search and cursor pagination.
- Deleting old log files.
- Managing users or Roles through the API.

## Further Notes

Build the Libraries and the Boilerplate first, then the Auth Service. Both belong to version 0.0.1.

Checked on 2026-12-24 with Bun 1.5.0 and PostgreSQL 18:

- `Bun.sql` converts `snake_case` to `camelCase`, also for SQL text run through `sql.unsafe`.
- `BIGINT` values come back as strings.
- A duplicate key raises an error with `errno` `23505`. Repositories must turn it into `CONFLICT`.
- Zod 4.6.7 and ArkType export JSON Schema through Standard Schema. Valibot 1.6.0 does not.
- `jose` 6.3.1 reads ES256 keys in PEM from multi-line values in `.env`, and rejects an HS256 token forged with the public key when verification is limited to ES256.
- `setSystemTime` also affects token expiry inside a running server in the same process.

`dbmate` needs `sslmode=disable` in a PostgreSQL URL without TLS.

The README still describes `greetings` and must be updated with the change.
