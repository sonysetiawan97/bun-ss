# 28 — Smaller functions for the contract parameters

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** 27 Refuse a params schema that requires a key the path does not have
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/27-refuse-params-schema-with-an-unknown-required-key.md`

## What to build

The part of the generator that describes the parameters of a route is split, so that the path parameters and the checks of the `params` schema against the path have a function of their own. No behaviour changes.

**Test seam:** seam B, the public imports of `http/openapi`, through the existing tests.

## Acceptance criteria

- [ ] The path parameters and both checks of the `params` schema against the path are in a function of their own, and the function that describes all parameters only joins the path and query parameters
- [ ] The existing tests pass without a change to their expectations, and every error message stays the same
- [ ] The committed API Contract does not change
