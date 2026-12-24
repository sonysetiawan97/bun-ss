# 04 — Separate tests for route method and null data

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/02-standard-request-and-response.md`

## What to build

The test that checks both the choice of a route by method and a `null` result kept in `data` becomes two tests, each named after its one concept.

## Acceptance criteria

- [ ] One test covers choosing a route by method, another covers a `null` result in `data`
- [ ] Every assertion of the old test is still made
- [ ] No source file changes
