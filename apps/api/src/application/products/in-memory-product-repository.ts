import { SkuTakenError, type Product } from "../../domain/product";
import type { ProductRepository } from "./product-repository";

/** For tests that need no database. */
export function inMemoryProductRepository(): ProductRepository {
  const products = new Map<string, Product>();
  return {
    async add(product) {
      if ([...products.values()].some(({ sku }) => sku === product.sku))
        throw new SkuTakenError();
      products.set(product.id, product);
    },
    read: async (id) => products.get(id),
    // shortcut: ignores `filters` and `sort`, and gives all, newest first; apply them here when a use case depends on them.
    async list({ page, limit }) {
      const kept = [...products.values()]
        .filter(({ deletedAt }) => !deletedAt)
        .reverse();
      return {
        products: kept.slice((page - 1) * limit, page * limit),
        total: kept.length,
      };
    },
  };
}
