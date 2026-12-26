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
  };
}
