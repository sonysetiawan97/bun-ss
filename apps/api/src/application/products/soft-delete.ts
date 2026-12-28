import { checkPrivilege, type Actor } from "@ss/auth";
import { privilegesByRole } from "../../domain/privileges";
import { ProductNotFoundError, type Product } from "../../domain/product";
import type { ProductRepository } from "./product-repository";

export async function softDelete(
  products: ProductRepository,
  actor: Actor,
  id: string,
): Promise<Product> {
  checkPrivilege(privilegesByRole, actor.role, "products:soft-delete");
  const product = await products.update(id, {
    deletedAt: new Date(),
    deletedBy: actor.id,
  });
  if (!product) throw new ProductNotFoundError();
  return product;
}
