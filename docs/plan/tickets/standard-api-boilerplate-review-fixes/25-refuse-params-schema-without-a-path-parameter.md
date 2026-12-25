# 25 — Refuse a params schema that misses a path parameter

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/16-refuse-params-schema-without-properties.md`

## What to build

A route whose `params` schema does not declare a parameter of its path makes the generation of the API Contract fail with a clear error. Today that parameter silently becomes a plain string, although the route can refuse every request.

**Test seam:** seam B, the public imports of `http/openapi`.

## Acceptance criteria

- [ ] Generating the API Contract for a route whose `params` schema lacks a parameter of the path throws an error that names the method, the path and the missing parameter
- [ ] A route with path parameters and no `params` schema still describes each parameter as a string
- [ ] The errors for schemas without top-level properties are unchanged, and the committed API Contract does not change

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:error-handling] `packages/http/src/openapi.ts:109`: only one direction of the mismatch is refused. A `params` schema that requires a key the path does not have, such as `{ id, itemId }` for `/a/:id`, still generates an API Contract that lists only `id`, although the route then answers every request with 400. Direction: also throw when a key in the `required` list of the `params` schema is not a parameter of the path.
- **Checks:** typecheck pass (24 files); tests pass (88 of 88); coverage 100% of lines and functions, threshold 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: 0 criteria
