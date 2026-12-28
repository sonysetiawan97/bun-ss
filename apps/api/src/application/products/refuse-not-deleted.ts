import {
  ProductNotDeletedError,
  ProductNotFoundError,
} from "../../domain/product";
import type { ProductRepository } from "./product-repository";

/** Says why a write that needs a soft-deleted product found none. */
export async function refuseNotDeleted(
  products: ProductRepository,
  id: string,
): Promise<never> {
  if (await products.read(id)) throw new ProductNotDeletedError();
  throw new ProductNotFoundError();
}
