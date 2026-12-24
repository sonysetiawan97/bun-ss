# bun-ss

[Bun](https://bun.com) HTTP API boilerplate with clean architecture, used as a skeleton for new projects.

## Getting started

```bash
bun install
bun run start
```

The server listens on port 3000. Set `PORT` to change it.

```bash
curl "http://localhost:3000/greetings?name=World"
```

```json
{"message":"Hello, World!"}
```

## API

| Route            | Query parameter   | Response                                                                                |
| ---------------- | ----------------- | --------------------------------------------------------------------------------------- |
| `GET /greetings` | `name` (required) | `200` with `{ "message" }`, or `400` with `{ "error" }` if `name` is missing or blank |

## Commands

| Command             | Purpose              |
| ------------------- | -------------------- |
| `bun run start`     | Start the API server |
| `bun run test`      | Run the tests        |
| `bun run typecheck` | Check types          |
| `bun lint`          | Find code problems   |
| `bun fmt`           | Format the code      |

## Structure

```
index.ts                  Composition root: wires all layers together
src/
  domain/                 Business rules, with no dependency on other layers
    greeting.ts
  application/            Use cases
    greet.ts
    greet.test.ts
  infrastructure/         HTTP routes
    routes.ts
    routes.test.ts
```

Dependencies only point inward: `infrastructure` → `application` → `domain`.

## Adding a route

1. Add the business rule in `src/domain/` and its use case in `src/application/`.
2. Add the path and method to `routes` in `src/infrastructure/routes.ts`.
