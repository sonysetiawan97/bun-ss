# 10 — Encode each log field on its own

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/04-logger.md`

## What to build

When one value in a log line cannot be encoded, only that value is replaced. Every other field stays, including the message and stack of the error that caused the line.

**Test seam:** seam B, the public imports of `logger`.

## Acceptance criteria

- [ ] An error whose `cause` has a throwing `toJSON` gives a line that still holds the error's message and stack, and a readable mark in place of the failing value
- [ ] A line with one failing field keeps its other object fields
- [ ] The logger never throws because of a field's value, and `BigInt` and cyclic values are written as before
