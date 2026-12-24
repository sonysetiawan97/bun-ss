# 07 — List products with pagination and Sort

- **Date:** 2026-12-24
- **Status:** ready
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
