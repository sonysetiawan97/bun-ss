# 03 — API Contract and documentation page

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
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

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 4 Suggestions.
- **Suggestion** [clean:error-handling] `packages/http/src/openapi.ts:76`: query parameters are read only from the top-level `properties` of the JSON Schema. A query schema that is a union or a record has none, so the contract lists no query parameters and no error is raised, although the route still validates them. No current route does this. Direction: throw, naming the route, when a query schema has no `properties`, as is already done for a validator that cannot export JSON Schema.
- **Suggestion** [clean:duplication] `packages/http/src/openapi.ts:131`: `errorsOf` repeats which error code each failed check gives, a rule that `handle` in `packages/http/src/route.ts` already holds. If one changes, the contract states the wrong errors, and only an API test that triggers that error would notice. Direction: keep the code of each request part in one place that both read.
- **Suggestion** [clean:function-size] `packages/http/src/openapi.ts:50`: `operationOf` spans about 80 lines and builds the parameters, the responses, the error schema, the security and the body. The pattern for path parameters is also written twice (lines 35 and 70). Direction: extract the parameters, the responses and the security into functions of their own, and share the pattern.
- **Suggestion** [clean:tests] `apps/api/src/infrastructure/docs.test.ts:61`: one test checks two concepts, a body that differs from its schema and a status that is not declared, and its name covers only the first. Direction: split it in two.
- **Checks:** typecheck pass (17 files); tests pass (41 of 41); coverage 100% of lines and functions, threshold 70%; acceptance 6 of 6 criteria met.
- uncovered: none
- unverified: 0 criteria. Not checked: `/docs` in a visible browser (headless Chrome only), and "Try it out" in Swagger UI.
