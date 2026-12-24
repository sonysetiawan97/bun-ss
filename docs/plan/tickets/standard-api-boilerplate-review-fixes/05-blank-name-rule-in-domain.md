# 05 — Blank name rule in the domain only

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/02-standard-request-and-response.md`

## What to build

The rule that a name must not be blank, its trimming and its message live in the domain only. The HTTP layer translates the domain error to an `HttpError` in one place, so the two can no longer drift apart and give a `500`.

**Test seam:** seam A, the HTTP API called with `fetch`, and seam C, the use case.

## Acceptance criteria

- [ ] The route schema of `greetings` no longer states the blank rule, the trimming or the message
- [ ] A blank `name` still answers `400 INVALID_QUERY` with a detail for the field `name` and the message "Name must not be empty"
- [ ] A missing or repeated `name` still answers `400 INVALID_QUERY` and names `name`
- [ ] The domain and application layers do not import `http`
- [ ] The committed API Contract is regenerated and its test passes

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:duplication] `apps/api/src/infrastructure/routes.ts:21`: the pair `INVALID_QUERY` and "Query is invalid" is also written in `packages/http/src/route.ts`, so the two answers for a wrong query can drift apart. Direction: let `@ss/http` build this error from its details, and call that from both places.
- **Checks:** typecheck pass (23 files); tests pass (67 of 67); coverage 100% of lines and functions in `packages/*`, thresholds 0.7 (`apps/**` is excluded from coverage); acceptance 5 of 5 criteria met.
- uncovered: none
- unverified: 0 criteria. The acceptance check did not rerun the contract generator, because it writes the file; it compared the contract from the routes with `openapi.json` instead.
