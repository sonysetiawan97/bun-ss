# 12 — Log a request whose handler throws

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/04-logger.md`

## What to build

A handler that throws or rejects still gives one log line at level `error` with the detail of the error, and the error is thrown again unchanged. No current handler does this, but the logging accepts any handler.

**Test seam:** the logging wrapper of the Boilerplate, called with a handler made for the test.

## Acceptance criteria

- [ ] A handler that throws, and one that rejects, each give exactly one `error` line with the request fields and the error's message
- [ ] The same error reaches the caller
- [ ] A handler that answers still gives exactly one line, as before

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 2 Suggestions.
- **Suggestion** [clean:function-size] `apps/api/src/infrastructure/logging.ts:21`: the function that `logged` returns now holds an inner `write` that picks the level from the status and shapes the line, next to the flow that calls the handler and throws its error again. Direction: move the choice of level to a small named function, so that the wrapper only shows the flow.
- **Suggestion** [clean:tests] `apps/api/src/infrastructure/logging.test.ts:140`: the test "a handler that %s gives one error line" also checks that the same error reaches the caller, which its name does not say. Direction: give that check its own test.
- **Checks:** typecheck pass (23 files); tests pass (78 of 78); coverage 97.95% of lines and 99.02% of functions, threshold 0.7; acceptance 3 of 3 criteria met.
- uncovered: none listed; `apps/**` is excluded from coverage by `bunfig.toml`, so `apps/api/src/infrastructure/logging.ts` is not measured
- unverified: 0 criteria
