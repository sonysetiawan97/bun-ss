# 02 — Report invalid JSON together with the other wrong fields

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/02-standard-request-and-response.md`

## What to build

A request whose body is not valid JSON gets one answer that names every wrong field, the path parameters and the query included, not only the body. The error is thrown from one place.

**Test seam:** seam B, the public imports of `http`.

## Acceptance criteria

- [ ] A request with a wrong path parameter, a wrong query and an invalid JSON body answers `400 VALIDATION_ERROR` and names all three
- [ ] A request where only the JSON is invalid answers as before: `400 VALIDATION_ERROR`, field `body`, message "Must be valid JSON"
- [ ] The code and message of the validation error are written once in the Library
