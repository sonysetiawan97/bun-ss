import { SkuTakenError, type Product } from "../../domain/product";
import type { ProductRepository } from "./product-repository";

/** For tests that need no database. */
export function inMemoryProductRepository(): ProductRepository {
  const products = new Map<string, Product>();
  const checkSku = (sku: string | undefined, id: string) => {
    if ([...products.values()].some((p) => p.sku === sku && p.id !== id))
      throw new SkuTakenError();
  };
  return {
    async add(product) {
      checkSku(product.sku, product.id);
      products.set(product.id, product);
    },
    async update(id, changes) {
      const stored = products.get(id);
      if (!stored || stored.deletedAt) return;
      if ("sku" in changes) checkSku(changes.sku, id);
      const product = { ...stored, ...changes };
      products.set(id, product);
      return product;
    },
    read: async (id) => products.get(id),
    // shortcut: ignores `filters` and `sort`, and gives all, newest first; apply them here when a use case depends on them.
    async list({ page, limit, deleted = false }) {
      const kept = [...products.values()]
        .filter(({ deletedAt }) => !!deletedAt === deleted)
        .reverse();
      return {
        products: kept.slice((page - 1) * limit, page * limit),
        total: kept.length,
      };
    },
    async restore(id) {
      const stored = products.get(id);
      if (!stored?.deletedAt) return;
      const product = { ...stored, deletedAt: null, deletedBy: null };
      products.set(id, product);
      return product;
    },
    async hardDelete(id) {
      return !!products.get(id)?.deletedAt && products.delete(id);
    },
  };
}
