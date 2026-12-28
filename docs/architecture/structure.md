# Structure: Standard API boilerplate and libraries

Companion of [PRD](../prd.md). The PRD holds the rules and the reasons; this file holds where things live. Changes are logged in the PRD changelog. Serves PRD requirements 1 to 5, 9, 11, 15, 32 and 34.

## Repository

```
package.json                  workspaces: ["apps/*", "packages/*"]
bunfig.toml                   test and coverage settings
compose.yaml                  PostgreSQL for integration tests
tsconfig.json                 shared by every package
tsconfig.build.json           builds the JavaScript of a packed Library
GLOSSARY.md
docs/
apps/
  api/                        the Boilerplate, copied for every new service
  auth/                       the Auth Service, runs once
packages/
  http/                       @ss/http
  logger/                     @ss/logger
  query/                      @ss/query
  auth/                       @ss/auth
```

## `apps/api`

```
index.ts                      composition root: wires all layers and Libraries together
openapi.json                  generated API Contract, never edited by hand
db/migrations/                dbmate SQL files
scripts/
  generate-openapi.ts         writes openapi.json
src/
  domain/                     entities, business rules and their errors
    product.ts
    privileges.ts             Roles and their Privileges in this service
  application/                use cases and repository interfaces
    products/                 one file per operation
      add.ts  list.ts  read.ts  update.ts
      soft-delete.ts  restore.ts  hard-delete.ts
      product-repository.ts   interface only
  infrastructure/
    http/                     route definitions, schemas, token middleware with getActor
    database/                 repositories written with Bun.sql
logs/{yy}/{mm}/{dd}/log       written at run time, ignored by git
```

## `apps/auth`

The same layout, with its own database, migrations and `openapi.json`. Only these parts differ:

```
scripts/
  add-admin.ts                makes the first admin
src/
  domain/
    user.ts
  application/
    register.ts  login.ts  refresh.ts  logout.ts  terminate.ts
    user-repository.ts        interface only
    session-repository.ts     interface only: the storage of @ss/auth, plus Terminate
    dependencies.ts           what the use cases work with
```

## Library entries

| Import | Contents | Runs on |
|---|---|---|
| `@ss/http` | Standard Request, Standard Response, error codes | every runtime |
| `@ss/http/openapi` | API Contract generator | every runtime |
| `@ss/logger` | levels, JSON format, context | every runtime |
| `@ss/logger/file` | dated log files | Bun, Node, Deno |
| `@ss/query` | Filter, Sort and pagination parsing, and their parameter description | every runtime |
| `@ss/query/sql` | SQL text and parameters for PostgreSQL | every runtime |
| `@ss/auth` | access tokens, refresh tokens, Session storage interface, Privilege check | every runtime |

Each entry is a file in the package's `src/`, listed under `exports` in its `package.json`: the source for Bun, and the JavaScript in `dist/` for every other runtime. `bun pm pack` builds `dist/`; git ignores it.

## Dependency direction

```
infrastructure  →  application  →  domain
```

- Applications are named without a scope (`api`, `auth`); only Libraries use `@ss/`, so the two can never clash.
- A Library never imports another Library or anything from `apps/`.
- `apps/api` and `apps/auth` never import each other and never share a database.
- `domain` imports nothing from the other layers.
- `application` may import only two Libraries: `@ss/query` for the parsed List query and `@ss/auth` for the Privilege check.

## Tests

Test files sit next to the file they test, as `<name>.test.ts`, the way the repository already does. Integration tests use the suffix `.integration.test.ts`.
