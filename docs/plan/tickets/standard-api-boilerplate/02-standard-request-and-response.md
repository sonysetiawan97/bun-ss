# 02 — Standard Request and Standard Response

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** 01 Turn the repository into a monorepo
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

The `http` Library exists, and `greetings` uses it. A route is defined once with its method, path, request schemas, response schema and access, and that definition validates the request and gives the handler typed data. Every answer has the Standard Response shape, errors use the fixed list of codes, and every request has a request ID. Validation accepts any Standard Schema validator; the Boilerplate uses Zod. Access is recorded in the definition here but not yet enforced.

**Test seam:** seam B, the public imports of `http`, and seam A, the HTTP API called with `fetch`.

## Acceptance criteria

- [ ] Success and error answers match the Standard Response in the API list, including `404` for an unknown path
- [ ] A wrong body, path parameter or query string answers `400` with the right code and names each wrong field
- [ ] An unexpected error answers `500 INTERNAL_ERROR` without any detail of the error
- [ ] A valid `X-Request-Id` comes back in `meta.requestId`; a missing or malformed one is replaced by a new ID
- [ ] A route definition without a stated access fails the type check
- [ ] The Library uses no `Bun.*` API and has no runtime dependency
- [ ] `http` reaches 70% coverage of lines and functions, and falling below that fails the tests
