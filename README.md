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

## Commands

| Command             | Purpose              |
| ------------------- | -------------------- |
| `bun run start`     | Start the API server |
| `bun run test`      | Run the tests        |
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
    src/
      domain/             Business rules, with no dependency on other layers
        greeting.ts
      application/        Use cases
        greet.ts
        greet.test.ts
      infrastructure/     HTTP routes
        routes.ts
        routes.test.ts
packages/
  http/                   @ss/http: route definitions, validation, Standard Response
    src/
```

Dependencies only point inward: `infrastructure` → `application` → `domain`.

## Adding a route

1. Add the business rule in `apps/api/src/domain/` and its use case in `apps/api/src/application/`.
2. Define the route with `route` from `@ss/http` in `apps/api/src/infrastructure/routes.ts`: method, path, access, request schemas, response schema and handler. Add it to `toRoutes`.

Access is stated on every route but not enforced yet.
