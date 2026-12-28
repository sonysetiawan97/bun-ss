# 09 — Update products

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-26 · bun-ss@uncommitted
- **Blocked by:** 06 Add and Read products
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

A user can change some fields of a product and leave the others as they are.

**Test seam:** seam A, the HTTP API called with `fetch`, on PostgreSQL, and seam C, the use cases with in-memory repositories.

## Acceptance criteria

- [ ] `PATCH /products/:id` changes only the fields sent and answers with the product
- [ ] The update Audit Fields change to the time and the Actor; the add fields do not
- [ ] A `sku` taken by another product answers `409`; sending the product's own `sku` succeeds
- [ ] A wrong or unknown field value answers `400` and changes nothing
- [ ] An unknown product answers `404`
- [ ] `openapi.json` is regenerated

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 3 Suggestions.
- **Suggestion** [clean:arguments] `apps/api/src/application/products/product-repository.ts:12`: `update` takes `Partial<Product>`, so a caller may also pass `id`, `createdAt` or `createdBy`, which an Update never changes, and may leave out `updatedAt` and `updatedBy`, which it always changes. Only the use case prevents both. Direction: a narrower type for `changes`, with the update Audit Fields required and `id` and the add fields left out.
- **Suggestion** [clean:error-handling] `apps/api/src/infrastructure/http/products.ts:23` and `:32`: Update refuses an unknown field, but Add still drops it silently, although the reason in the comment holds for both. The API list states neither rule. Direction: make `newProduct` strict too, or state the difference in the API list.
- **Suggestion** [clean:tests] `apps/api/src/infrastructure/products.integration.test.ts:340` and `apps/api/src/application/products/update.test.ts:34`: one test checks two rules, that the product's own `sku` is accepted and that another's is refused. Direction: one test for each rule.
- **Checks:** typecheck pass (47 files); tests pass (195 of 195); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (83 of 83, run by the acceptance check on PostgreSQL); acceptance 6 of 6 criteria met.
- unverified: the test check did not run the integration tests (`*.integration.test.ts`), because they need PostgreSQL; the acceptance check ran them. Update of a soft-deleted product is tested only with the in-memory repository, not on PostgreSQL. 0 criteria unverified.
