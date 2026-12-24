# 08 — Filter products

- **Date:** 2026-12-24
- **Status:** ready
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
