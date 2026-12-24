# 02 — Report invalid JSON together with the other wrong fields

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/02-standard-request-and-response.md`

## What to build

A request whose body is not valid JSON gets one answer that names every wrong field, the path parameters and the query included, not only the body. The error is thrown from one place.

**Test seam:** seam B, the public imports of `http`.

## Acceptance criteria

- [ ] A request with a wrong path parameter, a wrong query and an invalid JSON body answers `400 VALIDATION_ERROR` and names all three
- [ ] A request where only the JSON is invalid answers as before: `400 VALIDATION_ERROR`, field `body`, message "Must be valid JSON"
- [ ] The code and message of the validation error are written once in the Library

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:function-size] `packages/http/src/route.ts:95`: `handle` now also reads and parses the body, with `undefined` as the sign of a failed parse, next to combining the results and calling the handler. Direction: when ticket 03 makes validation return either the value or the wrong fields, move reading the body into its own function with that same return shape, so `handle` only combines results.
- **Checks:** typecheck pass (23 files); tests pass (65 of 65); coverage 100% of lines and functions, thresholds 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: 0 criteria.
