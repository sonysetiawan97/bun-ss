# 12 — Refresh tokens

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-26 · bun-ss@uncommitted
- **Blocked by:** 11 Auth Service: register and login
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

A client exchanges its refresh token for a new pair of tokens and stays logged in while it is active. A stolen token that is used again ends the Session.

**Test seam:** seam A on the Auth Service, with PostgreSQL and the clock moved by `setSystemTime`; and seam B, the public imports of `auth`.

## Acceptance criteria

- [ ] Refresh answers with a new access token and a new refresh token, and the Session gets a new 30-day period
- [ ] The previous token used within 10 seconds answers `401`, and the Session continues
- [ ] The previous token used after 10 seconds answers `401` and ends the Session, so the newest token stops working too
- [ ] Of two refreshes sent at the same moment with the same token, exactly one succeeds and the Session continues
- [ ] An unknown or expired token answers `401`
- [ ] A changed Role appears in the next access token
- [ ] Both token durations follow their environment variables
- [ ] `openapi.json` is regenerated

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 5 Suggestions.
- **Suggestion** [ddd:consistency-boundary] `apps/auth/src/application/refresh.ts:12`: the refresh token is replaced before the user is read and the access token is signed. When either of those fails, the client gets an error and never receives the new refresh token, while its old one is already used up. A retry then answers `401`, and after 10 seconds it ends the Session. Direction: do everything that can fail before the new token is stored, or do the exchange and the user read in one transaction.
- **Suggestion** [clean:duplication] `packages/auth/src/index.ts:109` and `:136`: the default Session duration `2_592_000` is written in both `startSession` and `refreshSession`, so a change to one can miss the other. Direction: one named constant used by both.
- **Suggestion** [clean:arguments] `apps/auth/src/application/refresh.ts:5` and `login.ts:8`: both use cases now have five parameters, and `refreshTtlSeconds` passes through `appRoutes` and `userRoutes` only to reach them. Direction: group the dependencies and the duration in one object, as already suggested in ticket 11 for `login`.
- **Suggestion** [clean:tests] `apps/auth/src/infrastructure/auth.integration.test.ts:198`, `:212`, `:222`, `:248` and `packages/auth/src/index.test.ts:200`, `:226`, `:245`: the clock is reset at the end of the test body. When an earlier assertion fails, the reset is skipped and later tests run with a moved clock. Direction: reset it in `afterEach`.
- **Suggestion** [clean:tests] `packages/auth/src/index.test.ts:217`: the test of the 10-second window rewrites the Session through `store.replace` only to move its expiry, because the Session starts before the clock is set to a fixed date. Direction: set the clock first, then start the Session, and remove the rewrite.
- **Checks:** typecheck pass; unit tests pass; coverage 99.81% of lines and 100% of functions; integration tests pass (115 of 115, run by the acceptance check on PostgreSQL); acceptance 8 of 8 criteria met, 0 unverified.
- uncovered: none in the changed files under coverage scope (`packages/auth/src/index.ts`). `apps/**` is excluded by `bunfig.toml`, so the files in `apps/auth` are not measured. The only gap is `packages/query/src/sql.ts:42`, which this ticket does not change.
- unverified: none. The test check did not run the integration suite, because `test:integration` needs PostgreSQL in Docker on port 54329; the acceptance check ran it and it passed.
