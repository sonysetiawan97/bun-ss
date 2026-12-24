# 05 — Blank name rule in the domain only

- **Date:** 2026-12-24
- **Status:** ready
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
