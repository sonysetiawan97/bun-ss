# 07 — One source for the error code of each request part

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** 03 Validation without an output parameter
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/03-api-contract.md`

## What to build

The rule that says which error code a wrong path parameter, query or body gives is held in one place. The request handling and the API Contract both read it, so the contract cannot state errors the route does not give. No behaviour changes.

**Test seam:** seam B, the public imports of `http` and `http/openapi`, through the existing tests.

## Acceptance criteria

- [ ] The error code of each request part is written once in the Library, and both the request handling and the generator use it
- [ ] The existing tests pass without a change to their expectations
- [ ] The committed API Contract does not change
