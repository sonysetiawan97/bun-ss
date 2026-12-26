import { checkPrivilege, type Actor } from "@ss/auth";
import { privilegesByRole } from "../../domain/privileges";
import type { ProductRepository } from "./product-repository";
import { refuseNotDeleted } from "./refuse-not-deleted";

export async function hardDelete(
  products: ProductRepository,
  actor: Actor,
  id: string,
): Promise<{ id: string }> {
  checkPrivilege(privilegesByRole, actor.role, "products:hard-delete");
  if (!(await products.hardDelete(id))) await refuseNotDeleted(products, id);
  return { id };
}
