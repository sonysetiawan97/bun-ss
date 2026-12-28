# Tech Stack: Standard API boilerplate and libraries

Companion of [PRD](../prd.md). The PRD holds the rules and the reasons; this file holds the tools and their versions. Changes are logged in the PRD changelog. Serves PRD requirements 4, 6, 17, 28, 31, 32 and 35 to 37.

Versions are the installed ones for Bun and TypeScript, and the latest published on 2026-12-24 for the rest.

## Runtime

| Need | Choice | Version | Used in | Why |
|---|---|---|---|---|
| Runtime | Bun | 1.5.0 | applications | Libraries also run elsewhere, see [ADR 0001](../adr/0001-libraries-use-web-standard-apis.md) |
| Language | TypeScript | 7.1.2 | all | strict mode, already set up |
| HTTP server | `Bun.serve` | built in | applications | no framework needed |
| Database client | `Bun.sql` | built in | applications | see [ADR 0002](../adr/0002-postgresql-without-an-orm.md) |
| Password hashing | `Bun.password` | built in | Auth Service | |
| JWT | `jose` | 6.3.1 | `auth` | no dependencies of its own; runs on every target runtime |
| Validation | `zod` | 4.6.7 | applications | exports JSON Schema through Standard Schema |
| Validator interface | Standard Schema | 1.1.0 | `http` | types only; lets each project pick its validator |

## Databases

| Database | Version |
|---|---|
| PostgreSQL | 18 |

Each application has its own database. In development both can sit on one server.

## Development

| Need | Choice | Version | Command |
|---|---|---|---|
| Packages and workspaces | Bun | 1.5.0 | `bun install` |
| Unit tests and coverage | `bun test` | 1.5.0 | `bun run test` |
| Integration tests | `bun test` with Docker Compose | - | `bun run test:integration` |
| Type check | `bun check` | 1.5.0 | `bun run typecheck` |
| Lint | `bun lint` | 1.5.0 | `bun lint` |
| Format | `bun fmt` | 1.5.0 | `bun fmt` |
| Migrations | `dbmate` | 2.39.0 | `bun run db:migrate`, `db:rollback`, `db:status` |
| API documentation page | Swagger UI, from a CDN | 5.36.0 | `GET /docs` |

## Environment variables

Each application reads its own.

| Name | Required | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | yes | - | connects to PostgreSQL |
| `JWT_PRIVATE_KEY` | in `apps/auth` | - | signs access tokens; ES256, PEM (PKCS #8); secret, never committed |
| `JWT_PUBLIC_KEY` | in every service | - | verifies access tokens; PEM (SPKI); not secret |
| `ACCESS_TOKEN_TTL_SECONDS` | no, `apps/auth` only | `900` | access token duration |
| `REFRESH_TOKEN_TTL_SECONDS` | no, `apps/auth` only | `2592000` | refresh token duration |
| `LOG_DIR` | no | `logs` | where log files are written, from the application folder |
| `PORT` | no | `3000` for `api`, `3001` for `auth` | |
| `NODE_ENV` | no | - | `production` turns off `/docs` and `/openapi.json` |

## Rejected

| Option | Reason |
|---|---|
| MySQL | doubled every migration and integration test, and no project needs it |
| An ORM | adds a dependency and hides the queries |
| Hono, Elysia or another framework | `Bun.serve` already routes; Libraries stay usable with any of them |
| `knex` for migrations | brings a query builder that would not be used |
| `drizzle-kit` for migrations | fits best with Drizzle ORM, which is not used |
| A migration runner of our own | rollback, status and bugs would be ours to maintain |
| HS256 for tokens | every service would hold the secret that signs tokens, see [ADR 0005](../adr/0005-separate-auth-service-with-asymmetric-tokens.md) |
| Scalar for `/docs` | replaced by Swagger UI, the more common choice |
