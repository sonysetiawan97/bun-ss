# 10 — Encode each log field on its own

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/04-logger.md`

## What to build

When one value in a log line cannot be encoded, only that value is replaced. Every other field stays, including the message and stack of the error that caused the line.

**Test seam:** seam B, the public imports of `logger`.

## Acceptance criteria

- [ ] An error whose `cause` has a throwing `toJSON` gives a line that still holds the error's message and stack, and a readable mark in place of the failing value
- [ ] A line with one failing field keeps its other object fields
- [ ] The logger never throws because of a field's value, and `BigInt` and cyclic values are written as before

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 3 Suggestions.
- **Suggestion** [clean:error-handling] `packages/logger/src/index.ts:41`: the fallback checks each field with `JSON.stringify(value)`, throws the result away, and encodes the whole line again outside any `try`. The second pass is one level deeper and builds one longer string, so a field at the limit of the stack or of the string length could pass the check and still make the logger throw. This comes from reading the code; it was not reproduced. No test reaches this fallback either. Direction: build the line from the strings that already succeeded, and add a test with a structure too deep to write.
- **Suggestion** [clean:error-handling] `packages/logger/src/index.ts:76`: `guarded` passes boxed `Number`, `String` and `Boolean` through, but not a boxed `BigInt`. `Object(5n)` is written as `{}`, so its value is lost without a mark. Direction: write it as its digits, like a primitive `BigInt`.
- **Suggestion** [clean:side-effects] `packages/logger/src/index.ts:38`: `encode` deletes `toJSON` from the object it receives, although its name promises only a conversion. Direction: leave the field out where the line is built, in `createLogger`.
- **Checks:** typecheck pass (23 files); tests pass (75 of 75); coverage 97.95% of lines and 99.02% of functions, thresholds 0.7; acceptance 3 of 3 criteria met.
- **Acceptance note:** a `fields` argument that is itself a revoked proxy, or a proxy with a throwing `ownKeys`, still makes the logger throw. This is the argument, not the value of a field.
- uncovered: none reported against the threshold; `packages/logger/src/index.ts` lines 41, 43-48 and 50-51 are not covered by tests.
- unverified: 0 criteria
