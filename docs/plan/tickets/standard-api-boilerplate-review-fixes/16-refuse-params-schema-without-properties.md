# 16 — Refuse a params schema the API Contract cannot describe

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/06-refuse-query-schema-without-properties.md`

## What to build

A route whose `params` schema has no top-level properties makes the generation of the API Contract fail with a clear error, as a `query` schema already does. Today every path parameter silently becomes a plain string.

**Test seam:** seam B, the public imports of `http/openapi`.

## Acceptance criteria

- [ ] Generating the API Contract for a route whose `params` schema has no top-level properties throws an error that names the method, the path and `params`
- [ ] A route with path parameters and no `params` schema still describes each parameter as a string
- [ ] The error for a `query` schema is unchanged, and the committed API Contract does not change

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:error-handling] `packages/http/src/openapi.ts:113`: a `params` object schema that does not declare a parameter of the path, such as a required `itemId` for `/a/:id`, still falls back to `{ type: "string" }` with no error, although the route then answers every request with 400. The new check covers only a schema without any top-level properties. Direction: use the fallback only for a route without a `params` schema, and throw when a `params` schema lacks a parameter of the path.
- **Checks:** typecheck pass (24 files); tests pass (82 of 82); coverage 97.95% of lines and 99.02% of functions, threshold 0.7; acceptance 3 of 3 criteria met.
- uncovered: none in the changed files; `packages/logger/src/index.ts` 41, 43-48, 50-51
- unverified: 0 criteria
