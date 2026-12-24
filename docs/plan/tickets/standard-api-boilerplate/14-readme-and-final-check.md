# 14 — README and final check

- **Date:** 2026-12-24
- **Status:** ready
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
