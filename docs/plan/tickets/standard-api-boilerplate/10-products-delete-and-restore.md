# 10 — Soft Delete, Restore and Hard Delete products

- **Date:** 2026-12-24
- **Status:** ready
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
