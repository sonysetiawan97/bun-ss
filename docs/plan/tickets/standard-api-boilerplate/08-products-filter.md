# 08 — Filter products

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-26 · bun-ss@uncommitted
- **Blocked by:** 07 List products with pagination and Sort
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

A user can narrow a List with the operators in the API list, combined freely with Sort and pagination.

**Test seam:** seam B, the public imports of `query`; `query/sql` run against PostgreSQL; and seam A, the HTTP API called with `fetch`.

## Acceptance criteria

- [ ] All 12 operators return the right records, checked on PostgreSQL and not by comparing SQL text
- [ ] Every Filter rule in the API list holds, including letter case, `%` and `_` as ordinary characters, and `NULL` with `neq` and `nin`
- [ ] Every recipe in the API list works on `products`
- [ ] Each case under "Rejected" in the API list answers `400 INVALID_QUERY` and names the parameter; several mistakes are reported together
- [ ] A value containing SQL is treated as plain text
- [ ] `total` counts only the filtered records
- [ ] `openapi.json` describes the Filters allowed on `products`

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 6 Suggestions.
- **Suggestion** [clean:comments] `apps/api/src/infrastructure/http/products.ts:49`: the comment says `parseQuery` rejects a parameter that is not described, but it rejects only `filter` and names that start with `filter[`. `?foo=1` or `?filters[price][eq]=1` is ignored without an error. Direction: say "a Filter that is not described", or reject every unknown parameter if that is the intent.
- **Suggestion** [clean:comments] `apps/api/src/application/products/product-repository.ts:9`: the comment on `list` still promises the count of all products that are not soft-deleted, but `total` now counts only those that match the Filters. Direction: say so in the comment.
- **Suggestion** [clean:function-size] `packages/query/src/index.ts:138`: `parseQuery` now also loops over the Filters, next to the parsing of `sort` and the number rules of `page` and `limit`. Only the parsing of one Filter was moved out. Repeats a Suggestion of ticket 07. Direction: move the Sort part, and the Filter loop, to their own functions, so that `parseQuery` only combines the parts.
- **Suggestion** [clean:names] `packages/query/src/index.ts:11` and `:40`: `values` means the allowed values in `Field` and the given values in `Filter`, and `parseFilter` and `valueOf` work with both. Direction: rename the one in `Field`, for example to `allowed`.
- **Suggestion** [clean:tests] `packages/query/src/index.test.ts:194`: the test searches the SQL text for the given values, while the spec's testing decisions say that a test does not check SQL text. Direction: keep the check on `params`, and leave the safety of values to the SQL injection cases in `sql.integration.test.ts`.
- **Suggestion** [clean:tests] `apps/api/src/infrastructure/products.integration.test.ts:201`: one test checks all five recipes and the filtered `total`, so the first failure hides the rest. Direction: one test for `total`, and one case for each recipe over shared products.
- **Checks:** typecheck pass (45 files); tests pass (190 of 190); coverage 99.81% of lines and 100% of functions, threshold 70%; integration tests pass (74 of 74, run by the acceptance check on PostgreSQL 18); acceptance 7 of 7 criteria met.
- uncovered: `packages/query/src/sql.ts:42` (new line, `case "in":` in the switch, not hit by unit tests).
- unverified: the test check did not run the integration tests (`*.integration.test.ts`), because they need PostgreSQL; the acceptance check ran them. No manual view of the new parameters in Swagger UI. 0 criteria unverified.
