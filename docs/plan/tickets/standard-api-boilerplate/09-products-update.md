# 09 — Update products

- **Date:** 2026-12-24
- **Status:** ready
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
