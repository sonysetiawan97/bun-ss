# 11 — Report an unexpected error once

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/04-logger.md`

## What to build

An unexpected error is reported once, in the JSON log line. The `http` Library no longer prints it: the application reads the error through the existing `unexpectedErrorOf` and decides where it goes.

**Test seam:** seam B, the public imports of `http`, and seam A, the HTTP API called with `fetch`.

## Acceptance criteria

- [ ] An unexpected error in the Boilerplate gives one log line with its detail and prints nothing else to stderr
- [ ] The `http` Library writes nothing to the console
- [ ] The public export that gives the error states, in its comment, that a project without a logger must report the error itself
- [ ] The response stays `500 INTERNAL_ERROR` without the detail

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:tests] `packages/http/src/index.test.ts:178`: one test checks two behaviours, the `500` response without detail and the silence of the Library. Its name says "prints nothing", but it watches only `console.error`, so output through `console.log` or `console.warn` would pass. Direction: move the silence check to its own test and watch every console method the name covers.
- **Checks:** typecheck pass (23 files); tests pass (76 of 76); coverage 97.95% of lines and 99.02% of functions, threshold 0.7; acceptance 4 of 4 criteria met.
- uncovered: none in the changed source files
- unverified: 0 criteria
