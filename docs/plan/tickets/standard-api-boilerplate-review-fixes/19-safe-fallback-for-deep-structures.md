# 19 — Safe fallback for a structure too deep to write

- **Date:** 2026-12-25
- **Status:** done
- **Selesai:** 2026-12-25 · bun-ss@uncommitted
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

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:tests] `packages/logger/src/index.test.ts:191`: the new test is slow. It takes most of the 17 s that `bun test packages/logger` needs, and has a timeout of 60 s, while user story 49 of the spec asks for fast tests that are run often. The cause is in `packages/logger/src/index.ts`: `open.some` in `readable` searches all open objects for every value, so its cost grows with the square of the depth. The same cost blocks a running service: one field 30,000 levels deep took 2 s to log, and one 50,000 levels deep took 7 s. The search is older than this ticket. Direction: keep the open objects in a `Set` next to the stack; in a trial copy the field of the test, 100,000 levels deep, then took 2.2 s instead of 6.7 s. Then lower the timeout. A boxed `String` with a throwing `toString` also reaches the fallback, in 1 ms, if a cheaper test is wanted; it does not test depth.
- **Checks:** typecheck pass (24 files); tests pass (84 of 84); coverage 100% of lines and functions, threshold 0.7; acceptance 4 of 4 criteria met.
- **Acceptance note:** when the fallback runs, a field before the one that fails is encoded twice, once in the failed first attempt and once in the fallback. The fallback itself encodes each field once.
- uncovered: none
- unverified: 0 criteria
