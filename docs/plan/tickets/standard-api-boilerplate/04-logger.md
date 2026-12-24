# 04 — Logger

- **Date:** 2026-12-24
- **Status:** ready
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
