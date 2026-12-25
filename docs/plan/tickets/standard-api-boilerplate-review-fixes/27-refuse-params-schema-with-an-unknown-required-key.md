# 27 — Refuse a params schema that requires a key the path does not have

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/25-refuse-params-schema-without-a-path-parameter.md`

## What to build

A route whose `params` schema requires a key that is not a parameter of its path makes the generation of the API Contract fail with a clear error. Today the API Contract leaves that key out, although the route refuses every request because the key is always missing.

**Test seam:** seam B, the public imports of `http/openapi`.

## Acceptance criteria

- [ ] Generating the API Contract for a route whose `params` schema requires a key that is not in the path throws an error that names the method, the path and the key
- [ ] A `params` schema with an optional key that is not in the path is still accepted, because the route can answer
- [ ] The other errors for `params` and `query` schemas are unchanged, and the committed API Contract does not change
