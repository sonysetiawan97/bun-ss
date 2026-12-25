# 18 — Encode a log line without changing it

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** 17 Write a boxed BigInt as its digits
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/10-encode-each-log-field.md`

## What to build

Encoding a log line does not delete anything from the object it receives. A top-level field named `toJSON` that holds a function is left out where the line is built. No behaviour changes.

**Test seam:** seam B, the public imports of `logger`.

## Acceptance criteria

- [ ] The function that encodes a line does not change its argument
- [ ] A line whose `fields` or context has a `toJSON` function keeps its other fields and leaves `toJSON` out, as before
- [ ] The objects the caller passes to the logger are not changed
