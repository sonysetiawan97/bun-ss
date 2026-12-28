import { checkPrivilege, type Actor } from "@ss/auth";
import { privilegesByRole } from "../../domain/privileges";
import type { Product } from "../../domain/product";
import type { ProductRepository } from "./product-repository";
import { refuseNotDeleted } from "./refuse-not-deleted";

export async function restore(
  products: ProductRepository,
  actor: Actor,
  id: string,
): Promise<Product> {
  checkPrivilege(privilegesByRole, actor.role, "products:restore");
  return (await products.restore(id)) ?? refuseNotDeleted(products, id);
}
