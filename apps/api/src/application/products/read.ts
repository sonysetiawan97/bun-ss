import { checkPrivilege, type Actor } from "@ss/auth";
import { privilegesByRole } from "../../domain/privileges";
import { ProductNotFoundError, type Product } from "../../domain/product";
import type { ProductRepository } from "./product-repository";

export async function read(
  products: ProductRepository,
  actor: Actor,
  id: string,
): Promise<Product> {
  checkPrivilege(privilegesByRole, actor.role, "products:read");
  const product = await products.read(id);
  if (!product || product.deletedAt) throw new ProductNotFoundError();
  return product;
}
