# 19 — Safe fallback for a structure too deep to write

- **Date:** 2026-12-25
- **Status:** ready
- **Blocked by:** 18 Encode a log line without changing it
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/10-encode-each-log-field.md`

## What to build

When a whole line cannot be written, the fallback builds it from the parts that were already written, instead of encoding the whole line a second time outside any guard. A test reaches the fallback.

**Test seam:** seam B, the public imports of `logger`.

## Acceptance criteria

- [ ] A field too deep to write is replaced by `"[Unencodable]"`, the line keeps its other fields, and the logger does not throw
- [ ] The fallback encodes each field once and does not encode the whole line again
- [ ] A test runs the fallback, so its lines are covered
- [ ] Every line stays one valid JSON object
