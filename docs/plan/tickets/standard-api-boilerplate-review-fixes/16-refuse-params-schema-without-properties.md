# 16 — Refuse a params schema the API Contract cannot describe

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/06-refuse-query-schema-without-properties.md`

## What to build

A route whose `params` schema has no top-level properties makes the generation of the API Contract fail with a clear error, as a `query` schema already does. Today every path parameter silently becomes a plain string.

**Test seam:** seam B, the public imports of `http/openapi`.

## Acceptance criteria

- [ ] Generating the API Contract for a route whose `params` schema has no top-level properties throws an error that names the method, the path and `params`
- [ ] A route with path parameters and no `params` schema still describes each parameter as a string
- [ ] The error for a `query` schema is unchanged, and the committed API Contract does not change
