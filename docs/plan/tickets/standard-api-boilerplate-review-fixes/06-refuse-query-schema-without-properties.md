# 06 — Refuse a query schema the API Contract cannot describe

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/03-api-contract.md`

## What to build

Generating the API Contract fails with a clear error when a query schema has no top-level properties, such as a union or a record. Today the contract silently lists no query parameters, although the route still validates them.

**Test seam:** seam B, the public imports of `http/openapi`.

## Acceptance criteria

- [ ] A route whose query schema is a union, or a record, makes the generator throw an error that names the route's method and path
- [ ] A route without a query schema, and one with an object schema, generate as before
- [ ] The committed API Contract does not change

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:error-handling] `packages/http/src/openapi.ts:78`: a path parameter schema without top-level properties, such as a union, still falls back to `{ type: "string" }` with no error, although the route validates it more strictly. The new check covers only `query`. No current route does this. Direction: apply the same check to `params`, and keep the fallback for a route without a `params` schema.
- **Checks:** typecheck pass (23 files); tests pass (69 of 69); coverage 100% of lines and functions, thresholds 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: 0 criteria
