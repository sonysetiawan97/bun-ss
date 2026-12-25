# 15 — Invalid query error built by the Library

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** 14 Error message next to the code of each request part
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/05-blank-name-rule-in-domain.md`

## What to build

A handler that finds a wrong query value through a domain rule gives the same error as the validation does, and the `http` Library builds that error. The application states only the wrong fields. No behaviour changes.

**Test seam:** seam A, the HTTP API, and seam B, the public imports of `http`.

## Acceptance criteria

- [ ] The `INVALID_QUERY` code with the message "Query is invalid" is written once in the repository's source, in the Library; tests and the generated API Contract do not count
- [ ] A blank `name` on `GET /greetings` gives the same response as before
- [ ] The part of the Library that builds the error is public and has a test
