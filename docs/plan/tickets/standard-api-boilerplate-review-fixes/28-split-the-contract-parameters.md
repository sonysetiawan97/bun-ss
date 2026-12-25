# 28 — Smaller functions for the contract parameters

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** 27 Refuse a params schema that requires a key the path does not have
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/27-refuse-params-schema-with-an-unknown-required-key.md`

## What to build

The part of the generator that describes the parameters of a route is split, so that the path parameters and the checks of the `params` schema against the path have a function of their own. No behaviour changes.

**Test seam:** seam B, the public imports of `http/openapi`, through the existing tests.

## Acceptance criteria

- [ ] The path parameters and both checks of the `params` schema against the path are in a function of their own, and the function that describes all parameters only joins the path and query parameters
- [ ] The existing tests pass without a change to their expectations, and every error message stays the same
- [ ] The committed API Contract does not change

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:names] `packages/http/src/openapi.ts:95`: `objectOf` was a local helper inside `parametersOf` and is now a function of the module, where its name does not say that it reads the JSON Schema of the `params` or `query` part of a route. It is also easy to confuse with `objectSchema`, which builds a schema. Direction: give it a name that states the part, such as `partSchemaOf`.
- **Known change:** a route with a fault in both its `params` and its `query` schema can now report the `params` error first, where it reported the `query` error before. Generation fails in both cases and the messages are the same. No test covers this order.
- **Checks:** typecheck pass (24 files); tests pass (91 of 91); coverage 100% of lines and functions, threshold 0.7; acceptance 3 of 3 criteria met.
- uncovered: none
- unverified: none
