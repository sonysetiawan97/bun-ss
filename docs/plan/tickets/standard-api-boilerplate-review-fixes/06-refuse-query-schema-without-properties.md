# 06 — Refuse a query schema the API Contract cannot describe

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/03-api-contract.md`

## What to build

Generating the API Contract fails with a clear error when a query schema has no top-level properties, such as a union or a record. Today the contract silently lists no query parameters, although the route still validates them.

**Test seam:** seam B, the public imports of `http/openapi`.

## Acceptance criteria

- [ ] A route whose query schema is a union, or a record, makes the generator throw an error that names the route's method and path
- [ ] A route without a query schema, and one with an object schema, generate as before
- [ ] The committed API Contract does not change
