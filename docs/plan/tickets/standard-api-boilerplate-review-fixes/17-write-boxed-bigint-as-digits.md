# 17 — Write a boxed BigInt as its digits

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/10-encode-each-log-field.md`

## What to build

A boxed `BigInt`, such as `Object(5n)`, is written in a log line as its digits, like a primitive `BigInt`. Today it is written as `{}`, so the value is lost without a mark.

**Test seam:** seam B, the public imports of `logger`.

## Acceptance criteria

- [ ] A field that holds `Object(5n)` is written as `"5"`, also inside an object or an array
- [ ] Primitive `BigInt` and boxed `Number`, `String` and `Boolean` values are written as before
