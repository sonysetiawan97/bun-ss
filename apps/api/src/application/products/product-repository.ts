import type { Product } from "../../domain/product";

export interface ProductRepository {
  /** Throws `SkuTakenError` when any product, soft-deleted ones too, has the `sku`. */
  add(product: Product): Promise<void>;
  /** Also gives a soft-deleted product. */
  read(id: string): Promise<Product | undefined>;
}
