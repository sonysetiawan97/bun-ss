# 17 — Write a boxed BigInt as its digits

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate-review-fixes/10-encode-each-log-field.md`

## What to build

A boxed `BigInt`, such as `Object(5n)`, is written in a log line as its digits, like a primitive `BigInt`. Today it is written as `{}`, so the value is lost without a mark.

**Test seam:** seam B, the public imports of `logger`.

## Acceptance criteria

- [ ] A field that holds `Object(5n)` is written as `"5"`, also inside an object or an array
- [ ] Primitive `BigInt` and boxed `Number`, `String` and `Boolean` values are written as before

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 0 Suggestions.
- **Checks:** typecheck pass (24 files); tests pass (83 of 83); coverage 97.97% of lines and 99.02% of functions, threshold 0.7; acceptance 2 of 2 criteria met.
- uncovered: none on changed lines; `packages/logger/src/index.ts` 41, 43-48, 50-51 are outside the change
- unverified: 0 criteria
