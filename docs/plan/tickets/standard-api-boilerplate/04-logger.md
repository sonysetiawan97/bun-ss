# 04 — Logger

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** 02 Standard Request and Standard Response
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

The `logger` Library exists, and the Boilerplate writes one JSON line per request to stdout and to a dated file. The main entry accepts any destination; the file destination is the separate `logger/file` entry.

**Test seam:** seam B, the public imports of `logger` and `logger/file`, and seam A, the HTTP API called with `fetch`.

## Acceptance criteria

- [ ] Each request gives one line with the fields in PRD requirement 13; `actorId` is empty until tokens exist
- [ ] Status 5xx logs as `error`, 4xx as `warn`, the rest as `info`
- [ ] The file is `logs/{yy}/{mm}/{dd}/log` by UTC date, and a request after midnight UTC goes to the new day's file
- [ ] `LOG_DIR` changes the location
- [ ] With an unwritable `LOG_DIR`, requests still succeed and stderr reports the failure
- [ ] Bodies, query strings and headers never appear in the log; the detail of an unexpected error does
- [ ] Only `logger/file` imports `node:fs`, and neither entry uses `Bun.*`
- [ ] `logger` reaches 70% coverage of lines and functions, and falling below that fails the tests

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 4 Suggestions.
- **Suggestion** [clean:error-handling] `packages/logger/src/index.ts:27`: when one field cannot be encoded, the fallback drops every object field, including an `error` that is itself readable. An error whose `cause` has a throwing `toJSON` gives a line with only `encodingError`, without the message of the crash; it then appears on stderr only. Direction: encode each field on its own, so that only the failing one is replaced.
- **Suggestion** [clean:duplication] `packages/http/src/route.ts:120`: an unexpected error is now reported twice, by `console.error` in the Library and by the log line that carries `unexpectedErrorOf`. The first is not a JSON line and does not reach the log file. Direction: decide on one reporter; if the Library keeps its own for projects without a logger, let the application turn it off.
- **Suggestion** [clean:error-handling] `apps/api/src/infrastructure/logging.ts:20`: a handler that throws or rejects gives no log line. No current handler does, because `route` catches everything, but `logged` accepts any handler, and its comment promises only the requests that are answered. Direction: log the failure as `error` and throw it again.
- **Suggestion** [clean:tests] `apps/api/src/infrastructure/routes.test.ts:5` and `docs.test.ts:7`: both start the real `api` without `LOG_DIR`, so each test run adds lines to `apps/api/logs/`, mixed with those of the development server. Direction: set `LOG_DIR` to a temporary folder for all tests in one place.
- **Checks:** typecheck pass (23 files); tests pass (64 of 64); coverage 100% of lines and functions, threshold 70%; acceptance 8 of 8 criteria met.
- uncovered: none
- unverified: 0 criteria.
