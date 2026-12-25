# 27 — Refuse a params schema that requires a key the path does not have

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/25-refuse-params-schema-without-a-path-parameter.md`

## What to build

A route whose `params` schema requires a key that is not a parameter of its path makes the generation of the API Contract fail with a clear error. Today the API Contract leaves that key out, although the route refuses every request because the key is always missing.

**Test seam:** seam B, the public imports of `http/openapi`.

## Acceptance criteria

- [ ] Generating the API Contract for a route whose `params` schema requires a key that is not in the path throws an error that names the method, the path and the key
- [ ] A `params` schema with an optional key that is not in the path is still accepted, because the route can answer
- [ ] The other errors for `params` and `query` schemas are unchanged, and the committed API Contract does not change

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:function-size] `packages/http/src/openapi.ts:91`: `parametersOf` now does four things in about 45 lines: it reads the object schemas, builds the path parameters, checks the `params` schema against the path in both directions, and builds the query parameters. Direction: move the path parameters and their two checks to a function of their own, so that `parametersOf` only joins the path and query parameters.
- **Known limit:** the check follows the `required` list that the validator exports. Zod lists a key with `.catch()` or `z.preprocess()` as required, even when the route accepts a request without it, so such an extra key is refused too. `.optional()` and `.default()` are accepted.
- **Checks:** typecheck pass (24 files); tests pass (91 of 91); coverage 100% of lines and functions, threshold 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: none
