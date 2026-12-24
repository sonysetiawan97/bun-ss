# 11 — Report an unexpected error once

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/04-logger.md`

## What to build

An unexpected error is reported once, in the JSON log line. The `http` Library no longer prints it: the application reads the error through the existing `unexpectedErrorOf` and decides where it goes.

**Test seam:** seam B, the public imports of `http`, and seam A, the HTTP API called with `fetch`.

## Acceptance criteria

- [ ] An unexpected error in the Boilerplate gives one log line with its detail and prints nothing else to stderr
- [ ] The `http` Library writes nothing to the console
- [ ] The public export that gives the error states, in its comment, that a project without a logger must report the error itself
- [ ] The response stays `500 INTERNAL_ERROR` without the detail
