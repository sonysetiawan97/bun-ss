# 03 — API Contract and documentation page

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** 02 Standard Request and Standard Response
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

The API Contract is generated from the route definitions, committed, and shown on an interactive page. The generator is the separate `http/openapi` entry, so other projects can use it too.

**Test seam:** seam B, the public imports of `http/openapi`, and seam A, the HTTP API called with `fetch`.

## Acceptance criteria

- [ ] The generated document is valid OpenAPI 3.1 and states each route's request, responses, errors and access
- [ ] One command regenerates `openapi.json`
- [ ] A test fails when a route definition changes and `openapi.json` is not regenerated
- [ ] `GET /openapi.json` serves the document and `GET /docs` shows it in Swagger UI, loaded from a CDN at a pinned version
- [ ] Both answer `404` when `NODE_ENV` is `production`
- [ ] API tests check each response against its schema, through a helper that later tickets reuse
