# 14 — README and final check

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-26 · bun-ss@uncommitted
- **Blocked by:** 08 Filter products, 09 Update products, 10 Soft Delete, Restore and Hard Delete products, 13 Logout and Terminate
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

A developer who has never seen the repository can start both applications, log in, call `products`, and make a new service by following the README. Every acceptance criterion in the PRD is confirmed.

**Test seam:** no new seam; this ticket runs the existing tests and checks by hand.

## Acceptance criteria

- [ ] The README covers setup, key generation, both databases, migrations, the first admin, tests, and starting both applications
- [ ] The README explains how to make a new service by copying the Boilerplate inside this repository
- [ ] The README warns that rate limiting is missing and must be added before production
- [ ] Following the README from a fresh clone works, up to a `products` call with a token from the Auth Service
- [ ] Each Library can be packed, installed in an empty project outside the repository, and imported
- [ ] No Library imports another, and the two applications never import each other
- [ ] Each of the 19 acceptance criteria in the PRD is checked, and the result is reported

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [clean:duplication] `README.md:84` and `README.md:97`: the settings table repeats the environment variables of `docs/architecture/tech-stack.md`, and the route table repeats the method, path and access columns of `docs/architecture/api-list.md`. A new setting or route must now be written in both places. Direction: keep each table in one document and link to it from the other.
- **Checks:** typecheck pass (77 files); unit tests pass (234 of 234, 19 files); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (119 of 119, run by the acceptance check on PostgreSQL); acceptance 7 of 7 criteria met, 0 unverified, with all 19 PRD criteria met.
- uncovered: `packages/query/src/sql.ts:42`, which this ticket does not change.
- unverified: the API on its default port 3000, held by another container; it was checked with `PORT`, the fallback the README gives.
- unverified: the test check did not run the integration suite, because it needs PostgreSQL in Docker on port 54329; the acceptance check ran it on its own PostgreSQL on port 54339 and it passed.
- **How it was checked:** the README was followed in a fresh clone of HEAD plus the uncommitted changes. PRD criterion 3 was checked with the Docker socket and database ports blocked, not with Docker stopped. PRD criterion 6 is proven in the `query` Library, because `products` has no nullable field to sort by. The Libraries were imported with Bun only.
