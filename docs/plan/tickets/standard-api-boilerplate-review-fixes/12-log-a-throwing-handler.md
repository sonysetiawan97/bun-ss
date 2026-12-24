# 12 — Log a request whose handler throws

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/04-logger.md`

## What to build

A handler that throws or rejects still gives one log line at level `error` with the detail of the error, and the error is thrown again unchanged. No current handler does this, but the logging accepts any handler.

**Test seam:** the logging wrapper of the Boilerplate, called with a handler made for the test.

## Acceptance criteria

- [ ] A handler that throws, and one that rejects, each give exactly one `error` line with the request fields and the error's message
- [ ] The same error reaches the caller
- [ ] A handler that answers still gives exactly one line, as before
