# 07 — One source for the error code of each request part

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** 03 Validation without an output parameter
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/03-api-contract.md`

## What to build

The rule that says which error code a wrong path parameter, query or body gives is held in one place. The request handling and the API Contract both read it, so the contract cannot state errors the route does not give. No behaviour changes.

**Test seam:** seam B, the public imports of `http` and `http/openapi`, through the existing tests.

## Acceptance criteria

- [ ] The error code of each request part is written once in the Library, and both the request handling and the generator use it
- [ ] The existing tests pass without a change to their expectations
- [ ] The committed API Contract does not change

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:duplication] `packages/http/src/route.ts:95`: the error code of a wrong part comes from `codeByPart`, but its message comes from a separate `wrong === "query"` check, so a change to the mapping can leave a code with the wrong message. Direction: keep the message next to the code of each part, so that the request handling names no part.
- **Checks:** typecheck pass (23 files); tests pass (69 of 69); coverage 100% of lines and functions, thresholds 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: 0 criteria
