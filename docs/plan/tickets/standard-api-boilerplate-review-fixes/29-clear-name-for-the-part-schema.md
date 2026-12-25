# 29 — Clear name for the function that reads a part's schema

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** 28 Smaller functions for the contract parameters
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/28-split-the-contract-parameters.md`

## What to build

The function `objectOf` in the generator of the API Contract gets a name that says that it reads the JSON Schema of the `params` or `query` part of a route, such as `partSchemaOf`. The present name is easy to confuse with `objectSchema`, which builds a schema. No behaviour changes.

**Test seam:** seam B, the public imports of `http/openapi`, through the existing tests.

## Acceptance criteria

- [ ] The function has a name that states the part it reads, and the name `objectOf` is no longer in the code
- [ ] Only the name changes: the existing tests pass without a change, and every error message stays the same
- [ ] The committed API Contract does not change
