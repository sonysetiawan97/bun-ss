# 01 — Unscoped application names

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** Suggestion in `docs/plan/tickets/standard-api-boilerplate/01-monorepo.md`

## What to build

The Boilerplate application is named `api`, without the `@ss/` scope, so an application can never take the name of a Library. The scope stays reserved for Libraries, as PRD requirement 2 lists them. This prepares for the Auth Service in `apps/auth`, whose scoped name would be the name of the `auth` Library.

## Acceptance criteria

- [ ] The Boilerplate's package is named `api`, and the lockfile agrees: `bun install --frozen-lockfile` passes
- [ ] The architecture document on structure states the rule: applications are unscoped, only Libraries use `@ss/`
- [ ] Start, test, typecheck and the contract command still work from the repository root
