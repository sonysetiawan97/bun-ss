# 15 — Packed Libraries run on Node

- **Date:** 2026-12-28
- **Status:** done
- **Selesai:** 2026-12-28 · bun-ss@uncommitted
- **Blocked by:** None — can start immediately
- **Source:** PRD, platform section: Libraries must also run on Node

## What to build

A packed Library ships JavaScript and type declarations, so Node can import it without a bundler. Bun keeps using the TypeScript source, in this repository and elsewhere.

## Acceptance criteria

- [ ] Node imports every entry of the four packed Libraries
- [ ] Inside this repository no build step is needed
- [ ] Test files are not packed

## Status notes

- **Review:** not run.
- **Checks** (tickets 08 to 15 together): typecheck and lint pass (85 files); unit tests pass (275 of 275); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (139 of 139).
- **How it was checked:** `packages/pack.integration.test.ts` packs each Library and imports it with Node 26. It needs `node`.
- unverified: Deno, edge runtimes and older Node versions; using the type declarations in another project.
