# bun-ss

[Bun](https://bun.com) HTTP API boilerplate with clean architecture, used as a skeleton for new projects.

Two applications, the Boilerplate (`apps/api`, the example resource `products`) and the Auth Service (`apps/auth`, users and tokens), on four Libraries: `@ss/http`, `@ss/logger`, `@ss/query` and `@ss/auth`.

> **Warning: there is no rate limiting.** Anyone can guess passwords through `POST /auth/login`. Add rate limiting, preferably in an API gateway, before any production use.

## Getting started

You need [Bun](https://bun.com) 1.5, Docker with Compose, and `openssl`. Run every command from the repository root.

### 1. Install

```bash
bun install
```

### 2. Keys and settings

The Auth Service signs tokens with an ES256 private key. Every other service verifies them with the public key. Run this once:

```bash
private_key="$(openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256)"
public_key="$(printf '%s\n' "$private_key" | openssl pkey -pubout)"
printf 'JWT_PRIVATE_KEY="%s"\nJWT_PUBLIC_KEY="%s"\n' "$private_key" "$public_key" >> apps/auth/.env
printf 'JWT_PUBLIC_KEY="%s"\n' "$public_key" >> apps/api/.env
echo 'DATABASE_URL=postgres://postgres:postgres@localhost:54329/auth?sslmode=disable' >> apps/auth/.env
echo 'DATABASE_URL=postgres://postgres:postgres@localhost:54329/api?sslmode=disable' >> apps/api/.env
```

Each application reads the `.env` file in its own folder. git ignores these files; never commit the private key.

### 3. Databases and migrations

Each application has its own database. `compose.yaml` starts one PostgreSQL server, and the migration commands create the databases `api` and `auth` on it.

```bash
docker compose up -d --wait
bun run db:migrate
bun run db:migrate:auth
```

An application never migrates its database at start: run its migration command after adding a migration.

### 4. First admin

Registration always gives the Role `user`. Only this script makes an `admin`; it asks for a password of at least 12 characters:

```bash
bun run add-admin admin@example.com
```

### 5. Start both applications

Each in its own terminal:

```bash
bun run start        # API, port 3000
```

```bash
bun run start:auth   # Auth Service, port 3001
```

If a port is taken, set another one, for example `PORT=3002 bun run start`.

### 6. Log in and call `products`

```bash
curl -s http://localhost:3001/auth/login -d '{"email":"admin@example.com","password":"<your password>"}'
```

Copy `data.accessToken` from the answer. It is valid for 15 minutes.

```bash
token='<accessToken>'
curl -s http://localhost:3000/products -H "Authorization: Bearer $token" -d '{"sku":"KOPI-1","name":"Kopi","price":25000}'
curl -s http://localhost:3000/products -H "Authorization: Bearer $token"
```

A new user registers with `POST /auth/register` and the same body as login.

## Settings

| Name                        | Used by          | Default                          |
| --------------------------- | ---------------- | -------------------------------- |
| `DATABASE_URL`              | both, required   |                                  |
| `JWT_PUBLIC_KEY`            | both, required   |                                  |
| `JWT_PRIVATE_KEY`           | `auth`, required |                                  |
| `ACCESS_TOKEN_TTL_SECONDS`  | `auth`           | `900`                            |
| `REFRESH_TOKEN_TTL_SECONDS` | `auth`           | `2592000`                        |
| `PORT`                      | both             | `3000` `api`, `3001` `auth`      |
| `LOG_DIR`                   | both             | `logs` in the application folder |
| `NODE_ENV`                  | both             | `production` hides the docs      |

## API

| Route                            | Access                 |
| -------------------------------- | ---------------------- |
| `POST /auth/register`            | `public`               |
| `POST /auth/login`               | `public`               |
| `POST /auth/refresh`             | `public`               |
| `POST /auth/logout`              | `authenticated`        |
| `POST /auth/terminate`           | `authenticated`        |
| `POST /products`                 | `products:add`         |
| `GET /products`                  | `products:list`        |
| `GET /products/:id`              | `products:read`        |
| `PATCH /products/:id`            | `products:update`      |
| `DELETE /products/:id`           | `products:soft-delete` |
| `POST /products/:id/restore`     | `products:restore`     |
| `DELETE /products/:id/permanent` | `products:hard-delete` |

`restore` and `hard-delete` are for `admin` only, as is listing with `deleted=true`. Every JSON endpoint answers with the Standard Response: `{ "data", "meta": { "requestId" } }`, or `{ "error": { "code", "message", "details" }, "meta" }`. Filter, Sort and pagination rules are in [the API list](docs/architecture/api-list.md).

## API Contract

The API Contract is generated from the route definitions into `apps/api/openapi.json` and `apps/auth/openapi.json`. Do not edit those files: run `bun run openapi` after changing a route, or the tests fail.

While an application runs, `GET /openapi.json` serves its contract and `GET /docs` shows it in Swagger UI, which needs internet access. Both answer `404` when `NODE_ENV` is `production`.

## Commands

| Command                                                         | Purpose                                                       |
| --------------------------------------------------------------- | ------------------------------------------------------------- |
| `bun run start`                                                 | Start the API                                                 |
| `bun run start:auth`                                            | Start the Auth Service                                        |
| `bun run add-admin <email>`                                     | Make an `admin`                                               |
| `bun run db:migrate`                                            | Apply the API migrations                                      |
| `bun run db:rollback`                                           | Undo the latest API migration                                 |
| `bun run db:status`                                             | Show which API migrations are applied                         |
| `bun run db:migrate:auth`, `db:rollback:auth`, `db:status:auth` | The same for the Auth Service                                 |
| `bun run test`                                                  | Run the unit tests and the coverage check, without a database |
| `bun run test:integration`                                      | Run the tests on PostgreSQL, started with Docker Compose      |
| `bun run openapi`                                               | Write both `openapi.json` files                               |
| `bun run typecheck`                                             | Check types                                                   |
| `bun lint`                                                      | Find code problems                                            |
| `bun fmt`                                                       | Format the code                                               |

`bun run test` needs no database and no `.env`. `bun run test:integration` drops and rebuilds the databases `api_test` and `auth_test`; it leaves `api` and `auth` alone.

## Making a new service

Copy the Boilerplate inside this repository, so that it keeps using the Libraries. The new service gets no login code and no user tables: it only needs the public key. This example makes `orders`.

```bash
cp -R apps/api apps/orders
rm -rf apps/orders/node_modules apps/orders/logs apps/orders/.env
sed -n '/^JWT_PUBLIC_KEY=/,/END PUBLIC KEY/p' apps/api/.env > apps/orders/.env
echo 'DATABASE_URL=postgres://postgres:postgres@localhost:54329/orders?sslmode=disable' >> apps/orders/.env
echo 'PORT=3002' >> apps/orders/.env
```

Then:

1. Set `name` in `apps/orders/package.json` to `orders`, and the contract title in `apps/orders/src/infrastructure/routes.ts`.
2. Add to the root `package.json` the scripts `start:orders`, `db:migrate:orders`, `db:rollback:orders` and `db:status:orders`, like the ones for `apps/api`, and add `apps/orders` to the `openapi` script.
3. Give its integration tests their own database: in `apps/orders/src/infrastructure/products.integration.test.ts` read `process.env.ORDERS_DATABASE_URL`, and add `orders_test` to the `test:integration` script the way `auth_test` is there.
4. Run `bun install`, `bun run db:migrate:orders`, `bun run openapi` and `bun run start:orders`.
5. Replace `products` with your own resource, including its migration and its Privileges in `src/domain/privileges.ts`.

## Using a Library elsewhere

No Library depends on another. Pack one and install the file in your project:

```bash
(cd packages/query && bun pm pack)   # writes ss-query-0.0.1.tgz
# then, in the other project:
bun add /path/to/packages/query/ss-query-0.0.1.tgz
```

The packages ship TypeScript source. Bun runs it directly; Node does not strip types inside `node_modules`, so a Node project needs a bundler or a TypeScript loader.

## Structure

A Bun workspaces monorepo.

```
package.json              Workspaces and root commands
tsconfig.json             Shared by every package
bunfig.toml               Test and coverage settings
compose.yaml              PostgreSQL for development and integration tests
apps/
  api/                    The Boilerplate
    index.ts              Composition root: wires all layers together
    openapi.json          Generated API Contract
    db/migrations/        dbmate SQL files
    scripts/              generate-openapi.ts
    src/
      domain/             Business rules, with no dependency on other layers
      application/        Use cases and repository interfaces
      infrastructure/     HTTP routes, token check, logging, docs
        http/             Route definitions of a resource
        database/         Repositories written with `Bun.sql`
  auth/                   The Auth Service, same layout, plus scripts/add-admin.ts
packages/
  http/                   @ss/http: route definitions, validation, Standard Response
  logger/                 @ss/logger: JSON lines, dated log files
  query/                  @ss/query: Filter, Sort and pagination, SQL text
  auth/                   @ss/auth: tokens, Sessions, Privilege check
```

Dependencies only point inward: `infrastructure` → `application` → `domain`. More in [the structure document](docs/architecture/structure.md).

## Adding a route

1. Add the business rule in `apps/api/src/domain/` and its use case in `apps/api/src/application/`.
2. Define the route with `route` from `@ss/http` in `apps/api/src/infrastructure/http/`: method, path, access, request schemas, response schema, the `errors` its handler throws, and handler. Add it to `appRoutes` in `routes.ts`, then run `bun run openapi`.

Access is `public`, `authenticated` or a Privilege. A route that is not `public` answers `401` without a valid `Authorization: Bearer` access token. The handler reads the Actor with `getActor(request)` and hands it to the use case, which checks the Privilege with `checkPrivilege` from `@ss/auth`; a refusal answers `403`.
