# 18 — Encode a log line without changing it

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** 17 Write a boxed BigInt as its digits
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/10-encode-each-log-field.md`

## What to build

Encoding a log line does not delete anything from the object it receives. A top-level field named `toJSON` that holds a function is left out where the line is built. No behaviour changes.

**Test seam:** seam B, the public imports of `logger`.

## Acceptance criteria

- [ ] The function that encodes a line does not change its argument
- [ ] A line whose `fields` or context has a `toJSON` function keeps its other fields and leaves `toJSON` out, as before
- [ ] The objects the caller passes to the logger are not changed

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:tests] `packages/logger/src/index.test.ts:160`: one test checks two behaviours, that a `toJSON` function does not take over the line and that the objects of the caller stay unchanged. Its name states only the first. Direction: move the two checks on `context` and `fields` to their own test, named after that behaviour.
- **Checks:** typecheck pass (24 files); tests pass (83 of 83); coverage 98.00% of lines and 99.02% of functions, threshold 0.7; acceptance 3 of 3 criteria met.
- uncovered: none on changed lines; `packages/logger/src/index.ts` 42, 44-49, 51-52 are outside the change
- unverified: 0 criteria
