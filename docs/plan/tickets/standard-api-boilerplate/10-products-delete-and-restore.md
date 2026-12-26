# 10 — Soft Delete, Restore and Hard Delete products

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-26 · bun-ss@uncommitted
- **Blocked by:** 07 List products with pagination and Sort
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

A user can Soft Delete a product. An admin can find it again, Restore it, or Hard Delete it for good.

**Test seam:** seam A, the HTTP API called with `fetch`, on PostgreSQL, and seam C, the use cases with in-memory repositories.

## Acceptance criteria

- [ ] After Soft Delete, the product is absent from List, and Read, Update and a second Soft Delete answer `404`
- [ ] `deleted=true` or `deleted=1` lists only soft-deleted products, and answers `403` without `products:restore`
- [ ] Restore clears the deletion Audit Fields, and the product is readable again
- [ ] Hard Delete removes the row and answers with the product's `id`
- [ ] Restore and Hard Delete answer `409` on a product that is not soft-deleted, and `404` on an unknown one
- [ ] The `sku` of a soft-deleted product stays taken
- [ ] A `user` gets `403` on Restore and Hard Delete
- [ ] `openapi.json` is regenerated

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 4 Suggestions.
- **Suggestion** [clean:duplication] `apps/api/src/infrastructure/http/products.ts:53` and `:80`: `deletedFlag` and its message repeat the boolean spellings and the error text that `packages/query/src/index.ts:58` and `:105` already hold. The API list has one rule for booleans anywhere in the query string, so a change in the Library would leave `deleted` behind. Direction: let `@ss/query` export its boolean parsing, or let an endpoint declare its own boolean parameter there.
- **Suggestion** [clean:tests] `apps/api/src/application/products/soft-delete.test.ts:60`, `:69`, `:78` and `:94`: the file also tests Restore, Hard Delete and List, while `docs/architecture/structure.md` puts tests next to the file they test, as `<name>.test.ts`. `restore.ts` and `hard-delete.ts` have no test file of their own. Direction: move those tests to `restore.test.ts`, `hard-delete.test.ts` and `list.test.ts`.
- **Suggestion** [clean:tests] `apps/api/src/infrastructure/products.integration.test.ts:405` and `apps/api/src/application/products/soft-delete.test.ts:25`: one test checks two rules, that a soft-deleted product is hidden and that its `sku` stays taken. Direction: one test for each rule.
- **Suggestion** [clean:names] `apps/api/src/infrastructure/products.integration.test.ts:380`: the helper `remove` also sends Restore, which removes nothing. Direction: a neutral name, such as `callProduct`.
- **Checks:** typecheck pass (52 files); unit tests pass (207 of 207); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (97 of 97, run by the acceptance check on PostgreSQL); acceptance 8 of 8 criteria met.
- unverified: the test check did not run the integration tests (`*.integration.test.ts`), because they need PostgreSQL; the acceptance check ran them. Coverage leaves out `apps/**`, so the changed files in `apps/api` have no report of uncovered lines. 0 criteria unverified.
