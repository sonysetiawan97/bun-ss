# 07 — List products with pagination and Sort

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-26 · bun-ss@uncommitted
- **Blocked by:** 06 Add and Read products
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

A user can List products page by page in an order they choose. The `query` Library exists: an endpoint declares its fields, the main entry parses Sort and pagination, and the `query/sql` entry turns the result into SQL. Its parameters appear in the API Contract.

**Test seam:** seam B, the public imports of `query`; `query/sql` run against PostgreSQL; and seam A, the HTTP API called with `fetch`.

## Acceptance criteria

- [ ] `page` and `limit` follow the pagination rules in the API list, and `meta.pagination` is correct, also for an empty result
- [ ] Sort follows the Sort rules in the API list, with several fields in both directions
- [ ] `NULL` comes last in both directions, and repeating a request gives the same order
- [ ] Without `sort`, the newest product comes first
- [ ] A field not declared for Sort, or a wrong `page` or `limit`, answers `400 INVALID_QUERY` and names the parameter
- [ ] `products` can be sorted only by the fields the API list allows
- [ ] `openapi.json` describes `sort`, `page` and `limit`
- [ ] `query` depends on no other Library, uses no `Bun.*` API, and reaches 70% coverage of lines and functions, enforced by the tests

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 5 Suggestions.
- **Suggestion** [clean:tests] `apps/api/src/application/products/list.test.ts:10`: no test checks that List leaves out a soft-deleted product, although `ProductRepository.list` promises it. Removing `WHERE deleted_at IS NULL` from the repository would pass every test. Direction: store a soft-deleted product, as `read.test.ts` does, and check `products` and `total`; do the same on PostgreSQL at the latest in ticket 10.
- **Suggestion** [clean:duplication] `apps/api/src/infrastructure/database/products.ts:43` and `:47`: the condition that chooses the listed products is written twice, once for the page and once for `total`. Filters (ticket 08) and `deleted=true` (ticket 10) must change both alike, or `total` is wrong. Direction: build the condition once and use it in both queries.
- **Suggestion** [clean:function-size] `packages/query/src/index.ts:34`: `parseQuery` holds the default Sort, the parsing and checking of `sort`, and the number rules of `page` and `limit`, with a reassigned `sort` and nested branches. Filter will be added to it next. Direction: move the Sort part to its own function, so that `parseQuery` only combines the parts.
- **Suggestion** [clean:tests] `apps/api/src/infrastructure/products.integration.test.ts:122`: one test checks the default order, the page cut, the default `page` and `limit`, and a page past the end. Direction: one test for each behaviour.
- **Suggestion** [clean:duplication] `README.md`: its route table lacks `GET /products` and its structure lacks `packages/query`, so this second copy of the route list no longer matches the code. Direction: add both, or link to the API list instead of repeating it.
- **Checks:** typecheck pass (45 files); tests pass (155 of 155); coverage 100% of lines and functions, threshold 70%; integration tests pass (30 of 30); acceptance 8 of 8 criteria met.
- uncovered: none reported. `apps/**` is excluded from coverage by `bunfig.toml`, so the changed application files are not measured.
- unverified: 0 criteria.
