# 01 — Turn the repository into a monorepo

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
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

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 1 Suggestion.
- **Suggestion** [ddd:ubiquitous-language] `apps/api/package.json:2`: the Boilerplate is named `@ss/api`, in the scope the PRD (requirement 2) lists only for Libraries. Following the same pattern in ticket 11, `apps/auth` would be `@ss/auth`, which is the Library's name, and `bun install` rejects duplicate workspace names. Direction: choose a naming rule for applications that cannot clash with Libraries, such as an unscoped `api`, before `apps/auth` is added.
- **Checks:** typecheck pass; tests pass (6 of 6); coverage 100% of lines and functions, no threshold configured; acceptance 5 of 5 criteria met.
- uncovered: none
- unverified: 0 criteria. Not checked: the default port 3000, and a clean install from an empty `node_modules`.
- Noted by acceptance, outside the criteria: the README tree omits `apps/api/package.json`, and `bun fmt --check` reports 8 files that need formatting.
