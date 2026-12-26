# 13 — Logout and Terminate

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-26 · bun-ss@uncommitted
- **Blocked by:** 12 Refresh tokens
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

A user can end the Session on the current device, or all of their Sessions at once.

**Test seam:** seam A on the Auth Service, with PostgreSQL.

## Acceptance criteria

- [ ] After Logout, this device's refresh token answers `401`, and another device can still refresh
- [ ] After Terminate, no device of that user can refresh, and other users are not affected
- [ ] Both answer `200` with `data` as `null`, and `401` without a valid access token
- [ ] Ended Sessions are deleted from the database
- [ ] Repeating Logout with an access token that has not expired still answers `200`
- [ ] `openapi.json` is regenerated

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 2 Suggestions.
- **Suggestion** [clean:speculative-generality] `packages/auth/src/index.ts:86`: `removeAll` is part of the Library's `SessionStore`, but no function of the Library calls it; only `terminate` in the Auth Service does. Every store given to the Library must still have it, as the two empty stubs in `packages/auth/src/index.test.ts` show. Direction: declare `removeAll` in an interface of the Auth Service that extends `SessionStore`, or keep it here if other users of the Library are meant to offer Terminate.
- **Suggestion** [clean:tests] `apps/auth/src/infrastructure/auth.integration.test.ts:279`: one test checks two rules, that Logout ends only this Session and that repeating it still answers `200`. A failure does not say by name which rule broke. Direction: one test for each rule.
- **Checks:** typecheck pass (77 files); unit tests pass (234 of 234); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (119 of 119, run by the acceptance check on PostgreSQL); acceptance 6 of 6 criteria met, 0 unverified.
- uncovered: none in the changed files under coverage scope. The only gap is `packages/query/src/sql.ts:42`, which this ticket does not change.
- unverified: none. The test check did not run the integration suite, because `test:integration` needs PostgreSQL in Docker on port 54329; the acceptance check ran it and it passed.
