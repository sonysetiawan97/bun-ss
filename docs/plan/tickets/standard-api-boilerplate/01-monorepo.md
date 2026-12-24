# 01 — Turn the repository into a monorepo

- **Date:** 2026-12-24
- **Status:** ready
- **Blocked by:** None — can start immediately
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

The repository becomes a Bun workspaces monorepo, and the existing `greetings` example runs from `apps/api` exactly as it does today. The layers `domain`, `application` and `infrastructure` stay as they are. Commands for start, test and typecheck work from the repository root. This prepares the ground: no behaviour changes, and no empty Library packages are made in advance.

**Test seam:** seam A and seam C, through the existing greeting tests, moved but not rewritten.

## Acceptance criteria

- [ ] `GET /greetings?name=World` answers exactly as before, started from the root
- [ ] The existing tests pass without changes to what they check
- [ ] `bun run test`, `bun run typecheck`, `bun lint` and the start command work from the root
- [ ] The Boilerplate and the root are at version `0.0.1`
- [ ] The README's commands and folder structure match the new layout
