# bun-ss

[Bun](https://bun.com) HTTP API boilerplate with clean architecture, used as a skeleton for new projects.

## Getting started

```bash
bun install
bun run start
```

The server listens on port 3000. Set `PORT` to change it. A `.env` file for the server goes in `apps/api/`.

```bash
curl "http://localhost:3000/greetings?name=World"
```

```json
{ "data": { "message": "Hello, World!" }, "meta": { "requestId": "..." } }
```

## API

| Route            | Query parameter   | `data` of the `200` answer |
| ---------------- | ----------------- | -------------------------- |
| `GET /greetings` | `name` (required) | `{ "message" }`            |

Every answer has the Standard Response shape: `{ "data", "meta": { "requestId" } }`, or `{ "error": { "code", "message", "details" }, "meta" }`. A missing or blank `name` answers `400 INVALID_QUERY`. See [the API list](docs/architecture/api-list.md#standard-response).

## API Contract

The API Contract is generated from the route definitions into `apps/api/openapi.json`. Do not edit that file: run `bun run openapi` after changing a route, or the tests fail.

While the server runs, `GET /openapi.json` serves the contract and `GET /docs` shows it in Swagger UI, which needs internet access. Both answer `404` when `NODE_ENV` is `production`.

## Commands

| Command             | Purpose              |
| ------------------- | -------------------- |
| `bun run start`     | Start the API server |
| `bun run test`      | Run the tests        |
| `bun run openapi`   | Write `openapi.json` |
| `bun run typecheck` | Check types          |
| `bun lint`          | Find code problems   |
| `bun fmt`           | Format the code      |

## Structure

A Bun workspaces monorepo. Run every command from the repository root.

```
package.json              Workspaces and root commands
tsconfig.json             Shared by every package
bunfig.toml               Test and coverage settings
apps/
  api/                    The Boilerplate
    index.ts              Composition root: wires all layers together
    openapi.json          Generated API Contract
    scripts/
      generate-openapi.ts
    src/
      domain/             Business rules, with no dependency on other layers
        greeting.ts
      application/        Use cases
        greet.ts
        greet.test.ts
      infrastructure/     HTTP routes
        routes.ts
        routes.test.ts
        docs.ts           `/openapi.json` and `/docs`
        docs.html         Swagger UI page served at `/docs`
        docs.test.ts
        contract-check.ts Checks a response against the contract, for tests
packages/
  http/                   @ss/http: route definitions, validation, Standard Response
    src/
```

Dependencies only point inward: `infrastructure` → `application` → `domain`.

## Adding a route

1. Add the business rule in `apps/api/src/domain/` and its use case in `apps/api/src/application/`.
2. Define the route with `route` from `@ss/http` in `apps/api/src/infrastructure/routes.ts`: method, path, access, request schemas, response schema, the `errors` its handler throws, and handler. Add it to `routes`, then run `bun run openapi`.

Access is stated on every route but not enforced yet.
