import type { ListQuery } from "@ss/query";
import type { Product } from "../../domain/product";

export type ProductListQuery = ListQuery & {
  /** Gives the soft-deleted products instead of the others. */
  deleted?: boolean;
};

export interface ProductRepository {
  /** Throws `SkuTakenError` when any product, soft-deleted ones too, has the `sku`. */
  add(product: Product): Promise<void>;
  /**
   * Writes only the fields in `changes` and gives the whole product.
   * Gives `undefined`, and changes nothing, when the product is unknown or soft-deleted.
   * Throws `SkuTakenError` when another product, soft-deleted ones too, has the `sku`.
   */
  update(id: string, changes: Partial<Product>): Promise<Product | undefined>;
  /** Also gives a soft-deleted product. */
  read(id: string): Promise<Product | undefined>;
  /**
   * One page of the products that are not soft-deleted, or with `deleted` of those that are,
   * and the count of all of them.
   */
  list(
    query: ProductListQuery,
  ): Promise<{ products: Product[]; total: number }>;
  /**
   * Clears `deletedAt` and `deletedBy`, and gives the whole product.
   * Gives `undefined`, and changes nothing, when the product is unknown or not soft-deleted.
   */
  restore(id: string): Promise<Product | undefined>;
  /** Removes a soft-deleted product. Gives `false` when it is unknown or not soft-deleted. */
  hardDelete(id: string): Promise<boolean>;
}
