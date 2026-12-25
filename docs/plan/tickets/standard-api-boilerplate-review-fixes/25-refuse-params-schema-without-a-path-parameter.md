# 25 — Refuse a params schema that misses a path parameter

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/16-refuse-params-schema-without-properties.md`

## What to build

A route whose `params` schema does not declare a parameter of its path makes the generation of the API Contract fail with a clear error. Today that parameter silently becomes a plain string, although the route can refuse every request.

**Test seam:** seam B, the public imports of `http/openapi`.

## Acceptance criteria

- [ ] Generating the API Contract for a route whose `params` schema lacks a parameter of the path throws an error that names the method, the path and the missing parameter
- [ ] A route with path parameters and no `params` schema still describes each parameter as a string
- [ ] The errors for schemas without top-level properties are unchanged, and the committed API Contract does not change
