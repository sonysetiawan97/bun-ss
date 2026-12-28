import { checkPrivilege, type Actor } from "@ss/auth";
import { privilegesByRole } from "../../domain/privileges";
import {
  checkProduct,
  ProductNotFoundError,
  type Product,
} from "../../domain/product";
import type { NewProduct } from "./add";
import type { ProductRepository } from "./product-repository";

export async function update(
  products: ProductRepository,
  actor: Actor,
  id: string,
  changes: Partial<NewProduct>,
): Promise<Product> {
  checkPrivilege(privilegesByRole, actor.role, "products:update");
  checkProduct(changes);
  const product = await products.update(id, {
    ...changes,
    updatedAt: new Date(),
    updatedBy: actor.id,
  });
  if (!product) throw new ProductNotFoundError();
  return product;
}
